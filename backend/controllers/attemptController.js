const Exam = require('../models/Exam');
const Question = require('../models/Question');
const Attempt = require('../models/Attempt');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const shuffle = require('../utils/shuffle');

const GRACE_MS = 30 * 1000; // network grace period after the timer ends

/**
 * Server-side evaluation. `rawAnswers` is { [questionId]: selectedIndex }.
 * The client never receives correct answers before submitting.
 */
async function evaluate(attempt, rawAnswers = {}, { auto = false } = {}) {
  const questions = await Question.find({ _id: { $in: attempt.questionOrder } });
  const byId = Object.fromEntries(questions.map((q) => [String(q._id), q]));

  let score = 0;
  let totalMarks = 0;
  attempt.answers = attempt.questionOrder.map((qid) => {
    const q = byId[String(qid)];
    if (!q) return { question: qid, selected: null, isCorrect: false, marksAwarded: 0 };
    totalMarks += q.marks;
    const raw = rawAnswers[String(qid)];
    const selected = Number.isInteger(raw) && raw >= 0 && raw < q.options.length ? raw : null;
    const isCorrect = selected === q.correctIndex;
    const marksAwarded = isCorrect ? q.marks : 0;
    score += marksAwarded;
    return { question: qid, selected, isCorrect, marksAwarded };
  });

  const exam = await Exam.findById(attempt.exam, 'passMarks');
  attempt.score = score;
  attempt.totalMarks = totalMarks;
  attempt.percentage = totalMarks ? Math.round((score / totalMarks) * 10000) / 100 : 0;
  attempt.passed = score >= (exam ? exam.passMarks : Infinity);
  attempt.status = 'submitted';
  attempt.submittedAt = new Date();
  attempt.autoSubmitted = auto;
  await attempt.save();
  return attempt;
}

// Strip answers before sending questions to the student
async function questionsForStudent(attempt) {
  const qs = await Question.find({ _id: { $in: attempt.questionOrder } }, 'text options marks').lean();
  const byId = Object.fromEntries(qs.map((q) => [String(q._id), q]));
  return attempt.questionOrder.map((id) => byId[String(id)]).filter(Boolean);
}

// POST /api/attempts/start/:examId
exports.start = asyncHandler(async (req, res) => {
  const exam = await Exam.findOne({ _id: req.params.examId, isPublished: true });
  if (!exam) throw httpError(404, 'Exam not found or not published');

  const now = new Date();
  let attempt = await Attempt.findOne({ exam: exam._id, student: req.user._id });

  if (attempt) {
    if (attempt.status === 'submitted') throw httpError(409, 'You have already submitted this exam');
    if (now > new Date(attempt.expiresAt.getTime() + GRACE_MS)) {
      await evaluate(attempt, {}, { auto: true });
      throw httpError(409, 'Time is up — your attempt was auto-submitted');
    }
    // resume the in-progress attempt (same order, same deadline)
  } else {
    if (exam.startAt && now < exam.startAt) throw httpError(403, 'This exam has not started yet');
    if (exam.endAt && now > exam.endAt) throw httpError(403, 'This exam window has closed');
    if (!exam.questions.length) throw httpError(400, 'This exam has no questions');

    let expiresAt = new Date(now.getTime() + exam.duration * 60 * 1000);
    if (exam.endAt && expiresAt > exam.endAt) expiresAt = exam.endAt; // can't run past the window

    attempt = await Attempt.create({
      exam: exam._id,
      student: req.user._id,
      questionOrder: shuffle(exam.questions), // randomised per student
      startedAt: now,
      expiresAt,
    });
  }

  res.json({
    attemptId: attempt._id,
    exam: { id: exam._id, title: exam.title, duration: exam.duration, totalMarks: exam.totalMarks },
    questions: await questionsForStudent(attempt),
    startedAt: attempt.startedAt,
    expiresAt: attempt.expiresAt,
    serverTime: now,
  });
});

// POST /api/attempts/:id/submit   body: { answers: { [questionId]: index } }
exports.submit = asyncHandler(async (req, res) => {
  const attempt = await Attempt.findOne({ _id: req.params.id, student: req.user._id });
  if (!attempt) throw httpError(404, 'Attempt not found');
  if (attempt.status === 'submitted') throw httpError(409, 'Answers can only be submitted once');

  const late = Date.now() > attempt.expiresAt.getTime() + GRACE_MS;
  // Late submissions are rejected: evaluated as blank.
  await evaluate(attempt, late ? {} : req.body.answers || {}, { auto: late || !!req.body.auto });
  res.json({ attemptId: attempt._id, late, score: attempt.score, totalMarks: attempt.totalMarks, passed: attempt.passed });
});

// GET /api/attempts/mine  — attempt history
exports.mine = asyncHandler(async (req, res) => {
  const attempts = await Attempt.find({ student: req.user._id, status: 'submitted' })
    .select('-answers -questionOrder')
    .populate('exam', 'title passMarks')
    .sort({ submittedAt: -1 });
  res.json(attempts);
});

// GET /api/attempts/:id  — result page (student sees own; teacher/admin can view)
exports.result = asyncHandler(async (req, res) => {
  const attempt = await Attempt.findById(req.params.id)
    .populate('exam', 'title passMarks totalMarks createdBy')
    .populate('student', 'name email')
    .populate('answers.question', 'text options correctIndex marks');
  if (!attempt) throw httpError(404, 'Attempt not found');

  const { role, _id } = req.user;
  const isOwner = String(attempt.student._id) === String(_id);
  const isExamTeacher = role === 'teacher' && attempt.exam && String(attempt.exam.createdBy) === String(_id);
  if (!isOwner && !isExamTeacher && role !== 'admin') throw httpError(403, 'Not allowed');
  if (attempt.status !== 'submitted') throw httpError(400, 'Attempt is still in progress');

  res.json(attempt);
});
