const Question = require('../models/Question');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');

// Teachers see their own bank; admin sees everything
const scope = (user) => (user.role === 'admin' ? {} : { createdBy: user._id });

// GET /api/questions?subject=&search=
exports.list = asyncHandler(async (req, res) => {
  const filter = scope(req.user);
  if (req.query.subject) filter.subject = req.query.subject;
  if (req.query.search) filter.text = { $regex: req.query.search, $options: 'i' };
  const questions = await Question.find(filter).sort({ createdAt: -1 });
  res.json(questions);
});

// GET /api/questions/subjects
exports.subjects = asyncHandler(async (req, res) => {
  res.json(await Question.distinct('subject', scope(req.user)));
});

// POST /api/questions
exports.create = asyncHandler(async (req, res) => {
  const { text, options, correctIndex, marks, subject, difficulty } = req.body;
  const q = await Question.create({ text, options, correctIndex, marks, subject, difficulty, createdBy: req.user._id });
  res.status(201).json(q);
});

async function findOwned(id, user) {
  const q = await Question.findOne({ _id: id, ...scope(user) });
  if (!q) throw httpError(404, 'Question not found');
  return q;
}

// PUT /api/questions/:id
exports.update = asyncHandler(async (req, res) => {
  const q = await findOwned(req.params.id, req.user);
  ['text', 'options', 'correctIndex', 'marks', 'subject', 'difficulty'].forEach((k) => {
    if (req.body[k] !== undefined) q[k] = req.body[k];
  });
  await q.save();
  res.json(q);
});

// DELETE /api/questions/:id
exports.remove = asyncHandler(async (req, res) => {
  const q = await findOwned(req.params.id, req.user);
  await q.deleteOne();
  res.json({ message: 'Question deleted' });
});
