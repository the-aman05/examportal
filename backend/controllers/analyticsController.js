const mongoose = require('mongoose');
const Exam = require('../models/Exam');
const Attempt = require('../models/Attempt');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');

// GET /api/analytics/exam/:examId — class performance via aggregation
exports.examAnalytics = asyncHandler(async (req, res) => {
  const filter = { _id: req.params.examId };
  if (req.user.role !== 'admin') filter.createdBy = req.user._id;
  const exam = await Exam.findOne(filter, 'title totalMarks passMarks duration');
  if (!exam) throw httpError(404, 'Exam not found');

  const examId = new mongoose.Types.ObjectId(req.params.examId);
  const match = { $match: { exam: examId, status: 'submitted' } };

  const [summary] = await Attempt.aggregate([
    match,
    {
      $group: {
        _id: null,
        attempts: { $sum: 1 },
        average: { $avg: '$score' },
        highest: { $max: '$score' },
        lowest: { $min: '$score' },
        averagePercentage: { $avg: '$percentage' },
        passed: { $sum: { $cond: ['$passed', 1, 0] } },
      },
    },
    {
      $project: {
        _id: 0,
        attempts: 1,
        highest: 1,
        lowest: 1,
        passed: 1,
        average: { $round: ['$average', 2] },
        averagePercentage: { $round: ['$averagePercentage', 2] },
        passPercentage: { $round: [{ $multiply: [{ $divide: ['$passed', '$attempts'] }, 100] }, 2] },
      },
    },
  ]);

  // score distribution in 10% buckets
  const distribution = await Attempt.aggregate([
    match,
    {
      $bucket: {
        groupBy: '$percentage',
        boundaries: [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100.01],
        default: 'other',
        output: { count: { $sum: 1 } },
      },
    },
  ]);

  // per-question accuracy
  const questionStats = await Attempt.aggregate([
    match,
    { $unwind: '$answers' },
    {
      $group: {
        _id: '$answers.question',
        attempted: { $sum: { $cond: [{ $ne: ['$answers.selected', null] }, 1, 0] } },
        correct: { $sum: { $cond: ['$answers.isCorrect', 1, 0] } },
        total: { $sum: 1 },
      },
    },
    { $lookup: { from: 'questions', localField: '_id', foreignField: '_id', as: 'q' } },
    { $unwind: '$q' },
    {
      $project: {
        _id: 0,
        questionId: '$_id',
        text: '$q.text',
        attempted: 1,
        correct: 1,
        accuracy: { $round: [{ $multiply: [{ $divide: ['$correct', '$total'] }, 100] }, 1] },
      },
    },
    { $sort: { accuracy: 1 } },
  ]);

  // leaderboard
  const students = await Attempt.aggregate([
    match,
    { $lookup: { from: 'users', localField: 'student', foreignField: '_id', as: 's' } },
    { $unwind: '$s' },
    { $sort: { score: -1, submittedAt: 1 } },
    {
      $project: {
        _id: 0, attemptId: '$_id', name: '$s.name', email: '$s.email',
        score: 1, percentage: 1, passed: 1, submittedAt: 1, autoSubmitted: 1,
      },
    },
  ]);

  res.json({
    exam,
    summary: summary || { attempts: 0, average: 0, highest: 0, lowest: 0, passed: 0, averagePercentage: 0, passPercentage: 0 },
    distribution,
    questionStats,
    students,
  });
});
