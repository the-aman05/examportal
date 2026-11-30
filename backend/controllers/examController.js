const Exam = require('../models/Exam');
const Question = require('../models/Question');
const Attempt = require('../models/Attempt');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');

async function computeTotal(questionIds) {
  const qs = await Question.find({ _id: { $in: questionIds } }, 'marks');
  if (qs.length !== questionIds.length) throw httpError(400, 'One or more questions do not exist');
  return qs.reduce((sum, q) => sum + q.marks, 0);
}

function validateWindow({ startAt, endAt }) {
  if (startAt && endAt && new Date(startAt) >= new Date(endAt)) throw httpError(400, 'End time must be after start time');
}

// GET /api/exams
//  teacher → own exams; admin → all; student → published exams + their attempt status
exports.list = asyncHandler(async (req, res) => {
  const { role, _id } = req.user;

  if (role === 'student') {
    const exams = await Exam.find({ isPublished: true })
      .select('-questions')
      .populate('createdBy', 'name')
      .sort({ startAt: 1, createdAt: -1 })
      .lean();
    const attempts = await Attempt.find({ student: _id }, 'exam status score totalMarks passed').lean();
    const byExam = Object.fromEntries(attempts.map((a) => [String(a.exam), a]));
    return res.json(exams.map((e) => ({ ...e, attempt: byExam[String(e._id)] || null })));
  }

  const filter = role === 'admin' ? {} : { createdBy: _id };
  const exams = await Exam.find(filter).populate('createdBy', 'name').sort({ createdAt: -1 }).lean();
  const counts = await Attempt.aggregate([
    { $match: { exam: { $in: exams.map((e) => e._id) }, status: 'submitted' } },
    { $group: { _id: '$exam', n: { $sum: 1 } } },
  ]);
  const countMap = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  res.json(exams.map((e) => ({ ...e, questionCount: e.questions.length, attemptCount: countMap[String(e._id)] || 0 })));
});

async function findManaged(id, user) {
  const filter = { _id: id };
  if (user.role !== 'admin') filter.createdBy = user._id;
  const exam = await Exam.findOne(filter);
  if (!exam) throw httpError(404, 'Exam not found');
  return exam;
}

// GET /api/exams/:id  (teacher/admin — full detail incl. questions)
exports.get = asyncHandler(async (req, res) => {
  const exam = await findManaged(req.params.id, req.user);
  await exam.populate('questions');
  res.json(exam);
});

// POST /api/exams
exports.create = asyncHandler(async (req, res) => {
  const { title, description, questions = [], duration, passMarks, startAt, endAt, isPublished } = req.body;
  validateWindow(req.body);
  const totalMarks = await computeTotal(questions);
  if (passMarks > totalMarks) throw httpError(400, `Pass marks (${passMarks}) exceed total marks (${totalMarks})`);
  if (isPublished && questions.length === 0) throw httpError(400, 'Cannot publish an exam with no questions');

  const exam = await Exam.create({
    title, description, questions, duration, passMarks, totalMarks,
    startAt: startAt || undefined, endAt: endAt || undefined,
    isPublished: !!isPublished, createdBy: req.user._id,
  });
  res.status(201).json(exam);
});

// PUT /api/exams/:id
exports.update = asyncHandler(async (req, res) => {
  const exam = await findManaged(req.params.id, req.user);
  const hasAttempts = await Attempt.exists({ exam: exam._id });

  if (hasAttempts && (req.body.questions || req.body.duration)) {
    throw httpError(409, 'Questions and duration are locked once students have attempted this exam');
  }

  ['title', 'description', 'duration', 'passMarks', 'isPublished'].forEach((k) => {
    if (req.body[k] !== undefined) exam[k] = req.body[k];
  });
  if (req.body.startAt !== undefined) exam.startAt = req.body.startAt || undefined;
  if (req.body.endAt !== undefined) exam.endAt = req.body.endAt || undefined;
  if (req.body.questions) {
    exam.questions = req.body.questions;
    exam.totalMarks = await computeTotal(req.body.questions);
  }
  validateWindow(exam);
  if (exam.passMarks > exam.totalMarks) throw httpError(400, 'Pass marks exceed total marks');
  if (exam.isPublished && exam.questions.length === 0) throw httpError(400, 'Cannot publish an exam with no questions');

  await exam.save();
  res.json(exam);
});

// DELETE /api/exams/:id
exports.remove = asyncHandler(async (req, res) => {
  const exam = await findManaged(req.params.id, req.user);
  await Attempt.deleteMany({ exam: exam._id });
  await exam.deleteOne();
  res.json({ message: 'Exam and its attempts deleted' });
});
