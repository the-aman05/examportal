// npm run seed — wipes the DB and inserts demo users, questions and an exam
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Question = require('./models/Question');
const Exam = require('./models/Exam');
const Attempt = require('./models/Attempt');

(async () => {
  await connectDB();
  await Promise.all([User.deleteMany(), Question.deleteMany(), Exam.deleteMany(), Attempt.deleteMany()]);

  const admin = await User.create({ name: 'Admin', email: 'admin@exam.com', password: 'admin123', role: 'admin' });
  const teacher = await User.create({ name: 'Ms. Sharma', email: 'teacher@exam.com', password: 'teacher123', role: 'teacher' });
  await User.create({ name: 'Aman', email: 'student@exam.com', password: 'student123', role: 'student' });
  await User.create({ name: 'Riya', email: 'riya@exam.com', password: 'student123', role: 'student' });

  const raw = [
    ['Which hook manages local state in a React function component?', ['useEffect', 'useState', 'useRef', 'useMemo'], 1, 'React'],
    ['What does JSX compile to?', ['HTML strings', 'React.createElement calls', 'Web Components', 'Template literals'], 1, 'React'],
    ['Which HTTP method is idempotent?', ['POST', 'PATCH', 'PUT', 'CONNECT'], 2, 'Web'],
    ['Default port for MongoDB?', ['3306', '5432', '27017', '6379'], 2, 'MongoDB'],
    ['Which Mongoose method returns plain JS objects for faster reads?', ['.exec()', '.lean()', '.populate()', '.select()'], 1, 'MongoDB'],
    ['In Express, what does next() do?', ['Ends the response', 'Passes control to the next middleware', 'Restarts the server', 'Parses JSON'], 1, 'Node'],
    ['Which aggregation stage groups documents?', ['$match', '$project', '$group', '$sort'], 2, 'MongoDB'],
    ['bcrypt is used for…', ['Encrypting traffic', 'Hashing passwords', 'Signing JWTs', 'Compressing files'], 1, 'Node'],
    ['A JWT consists of how many dot-separated parts?', ['2', '3', '4', '5'], 1, 'Web'],
    ['Time complexity of binary search?', ['O(n)', 'O(log n)', 'O(n log n)', 'O(1)'], 1, 'DSA'],
  ];
  const questions = await Question.insertMany(
    raw.map(([text, options, correctIndex, subject]) => ({ text, options, correctIndex, subject, marks: 2, createdBy: teacher._id }))
  );

  await Exam.create({
    title: 'MERN Fundamentals Quiz',
    description: '10 MCQs on React, Node, Express and MongoDB. 2 marks each, no negative marking.',
    questions: questions.map((q) => q._id),
    duration: 10,
    totalMarks: questions.reduce((s, q) => s + q.marks, 0),
    passMarks: 8,
    isPublished: true,
    createdBy: teacher._id,
  });

  console.log('Seeded. Logins:');
  console.log('  admin@exam.com / admin123');
  console.log('  teacher@exam.com / teacher123');
  console.log('  student@exam.com / student123   (also riya@exam.com)');
  void admin;
  await mongoose.disconnect();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
