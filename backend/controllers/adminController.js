const User = require('../models/User');
const Exam = require('../models/Exam');
const Question = require('../models/Question');
const Attempt = require('../models/Attempt');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');

// GET /api/admin/stats
exports.stats = asyncHandler(async (req, res) => {
  const [roles, exams, questions, attempts] = await Promise.all([
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    Exam.countDocuments(),
    Question.countDocuments(),
    Attempt.aggregate([
      { $match: { status: 'submitted' } },
      { $group: { _id: null, count: { $sum: 1 }, avgPct: { $avg: '$percentage' }, passed: { $sum: { $cond: ['$passed', 1, 0] } } } },
    ]),
  ]);
  const users = Object.fromEntries(roles.map((r) => [r._id, r.count]));
  const a = attempts[0] || { count: 0, avgPct: 0, passed: 0 };
  res.json({
    users: { teacher: users.teacher || 0, student: users.student || 0, admin: users.admin || 0 },
    exams,
    questions,
    attempts: a.count,
    averagePercentage: Math.round((a.avgPct || 0) * 100) / 100,
    passPercentage: a.count ? Math.round((a.passed / a.count) * 10000) / 100 : 0,
  });
});

// GET /api/admin/users?role=&search=
exports.listUsers = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.search) {
    const rx = { $regex: req.query.search, $options: 'i' };
    filter.$or = [{ name: rx }, { email: rx }];
  }
  res.json(await User.find(filter).sort({ createdAt: -1 }));
});

// POST /api/admin/users  — create any role (incl. admin)
exports.createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) throw httpError(400, 'Name, email and password are required');
  const user = await User.create({ name, email, password, role });
  res.status(201).json(user);
});

// PATCH /api/admin/users/:id  — change role / enable-disable
exports.updateUser = asyncHandler(async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) throw httpError(400, 'You cannot modify your own admin account here');
  const user = await User.findById(req.params.id);
  if (!user) throw httpError(404, 'User not found');
  if (req.body.role) user.role = req.body.role;
  if (req.body.isActive !== undefined) user.isActive = !!req.body.isActive;
  await user.save();
  res.json(user);
});

// DELETE /api/admin/users/:id
exports.deleteUser = asyncHandler(async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) throw httpError(400, 'You cannot delete yourself');
  const user = await User.findById(req.params.id);
  if (!user) throw httpError(404, 'User not found');
  await Attempt.deleteMany({ student: user._id });
  await user.deleteOne();
  res.json({ message: 'User deleted' });
});
