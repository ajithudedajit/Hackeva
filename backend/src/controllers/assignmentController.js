const Assignment = require('../models/Assignment');
const Course = require('../models/Course');
const Notification = require('../models/Notification');

// @desc    Create assignment/quiz
// @route   POST /api/assignments
const createAssignment = async (req, res) => {
  try {
    const { title, description, course, dueDate, totalMarks, type, questions, attachments, questionImage, timeLimit } = req.body;

    const assignment = await Assignment.create({
      title, description, course, dueDate, totalMarks, type, questions, attachments,
      questionImage: questionImage || '',
      timeLimit: timeLimit || 0,
      teacher: req.user.id,
    });

    // Populate course info before returning
    const populated = await Assignment.findById(assignment._id)
      .populate('course', 'title subject')
      .populate('teacher', 'name');

    // Notify enrolled students about the new assignment
    try {
      const course = await Course.findById(populated.course._id || populated.course);
      if (course && course.students.length > 0) {
        const dueStr = new Date(dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
        const notifs = course.students.map(sid => ({
          recipient: sid,
          sender: req.user.id,
          type: 'assignment',
          title: `New ${type === 'quiz' ? 'Quiz' : 'Assignment'}: ${title}`,
          message: `${req.user.name} posted "${title}" — due ${dueStr}. Total marks: ${totalMarks}.`,
          link: `/assignments`,
          priority: 'medium',
        }));
        await Notification.insertMany(notifs);
      }
    } catch (notifErr) {
      console.log('Assignment notification failed (non-critical):', notifErr.message);
    }

    res.status(201).json({ success: true, assignment: populated });
  } catch (error) {
    console.error('Create assignment error:', error);
    res.status(500).json({ success: false, message: 'Error creating assignment' });
  }
};

// @desc    Get assignments for a course
// @route   GET /api/assignments?course=xxx
const getAssignments = async (req, res) => {
  try {
    const filter = {};
    if (req.query.course) filter.course = req.query.course;
    if (req.user.role === 'teacher') filter.teacher = req.user.id;
    // Students and admins see all assignments (no extra filter needed)

    const assignments = await Assignment.find(filter)
      .populate('course', 'title subject')
      .populate('teacher', 'name')
      .populate('submissions.student', 'name email')
      .sort('-createdAt');

    res.json({ success: true, count: assignments.length, assignments });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching assignments' });
  }
};

// @desc    Get single assignment
// @route   GET /api/assignments/:id
const getAssignment = async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id)
      .populate('course', 'title subject')
      .populate('teacher', 'name')
      .populate('submissions.student', 'name email');

    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Assignment not found' });
    }

    res.json({ success: true, assignment });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching assignment' });
  }
};

// @desc    Submit assignment (with image support)
// @route   POST /api/assignments/:id/submit
const submitAssignment = async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Assignment not found' });
    }

    // Check if already submitted
    const existingSubmission = assignment.submissions.find(
      s => s.student.toString() === req.user.id
    );

    // Accept both 'text' and 'textAnswer' field names from frontend
    const textContent = req.body.text || req.body.textAnswer || '';
    const answerImages = req.body.answerImages || [];

    if (existingSubmission) {
      // Update existing submission
      existingSubmission.files = req.body.files || existingSubmission.files;
      existingSubmission.text = textContent || existingSubmission.text;
      existingSubmission.answerImages = answerImages.length > 0 ? answerImages : existingSubmission.answerImages;
      existingSubmission.submittedAt = Date.now();
    } else {
      assignment.submissions.push({
        student: req.user.id,
        files: req.body.files || [],
        text: textContent,
        answerImages: answerImages,
      });
    }

    await assignment.save();
    res.json({ success: true, message: 'Assignment submitted successfully' });
  } catch (error) {
    console.error('Submit assignment error:', error);
    res.status(500).json({ success: false, message: 'Error submitting assignment' });
  }
};

// @desc    Grade assignment submission
// @route   PUT /api/assignments/:id/grade/:studentId
const gradeSubmission = async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Assignment not found' });
    }

    const submission = assignment.submissions.find(
      s => s.student.toString() === req.params.studentId
    );

    if (!submission) {
      return res.status(404).json({ success: false, message: 'Submission not found' });
    }

    submission.marks = req.body.marks;
    submission.feedback = req.body.feedback;
    submission.isGraded = true;

    await assignment.save();

    // Create notification for student
    await Notification.create({
      recipient: req.params.studentId,
      sender: req.user.id,
      type: 'grade',
      title: 'Assignment Graded',
      message: `Your assignment "${assignment.title}" has been graded. Marks: ${req.body.marks}/${assignment.totalMarks}`,
      link: `/assignments/${assignment._id}`,
    });

    res.json({ success: true, message: 'Submission graded successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error grading submission' });
  }
};

// @desc    Submit quiz answers and auto-grade
// @route   POST /api/assignments/:id/quiz-submit
const submitQuiz = async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment || assignment.type !== 'quiz') {
      return res.status(404).json({ success: false, message: 'Quiz not found' });
    }

    // Check if already submitted
    const alreadySubmitted = assignment.submissions.find(
      s => s.student.toString() === req.user.id
    );
    if (alreadySubmitted) {
      return res.status(400).json({ success: false, message: 'Quiz already submitted' });
    }

    const { answers } = req.body; // Array of selected answer indices
    let totalScore = 0;

    // Auto-grade MCQs
    assignment.questions.forEach((q, idx) => {
      if (answers[idx] === q.correctAnswer) {
        totalScore += q.marks;
      }
    });

    const totalPossible = assignment.questions.reduce((sum, q) => sum + q.marks, 0);

    // Save submission
    assignment.submissions.push({
      student: req.user.id,
      text: JSON.stringify(answers),
      marks: totalScore,
      isGraded: true,
      feedback: `Auto-graded: ${totalScore}/${totalPossible}`,
    });

    await assignment.save();

    res.json({
      success: true,
      score: totalScore,
      total: totalPossible,
      percentage: Math.round((totalScore / totalPossible) * 100),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error submitting quiz' });
  }
};

// @desc    Get XP/performance stats for a student
// @route   GET /api/assignments/xp/:studentId?
const getStudentXP = async (req, res) => {
  try {
    const studentId = req.params.studentId || req.user.id;
    
    const assignments = await Assignment.find({
      'submissions.student': studentId,
    });

    let totalXP = 0;
    let quizzesCompleted = 0;
    let assignmentsCompleted = 0;
    let totalMarks = 0;
    let totalPossible = 0;
    let perfectScores = 0;

    assignments.forEach(a => {
      const sub = a.submissions.find(s => s.student.toString() === studentId);
      if (!sub) return;

      if (a.type === 'quiz') {
        quizzesCompleted++;
        if (sub.isGraded && sub.marks !== undefined) {
          totalMarks += sub.marks;
          totalPossible += a.totalMarks;
          // XP: quiz marks * 2
          totalXP += sub.marks * 2;
          if (sub.marks === a.totalMarks) perfectScores++;
        }
      } else {
        assignmentsCompleted++;
        if (sub.isGraded && sub.marks !== undefined) {
          totalMarks += sub.marks;
          totalPossible += a.totalMarks;
          // XP: assignment marks * 3
          totalXP += sub.marks * 3;
          if (sub.marks === a.totalMarks) perfectScores++;
        }
        // Submission bonus
        totalXP += 10;
      }
    });

    // Determine badges
    const badges = [];
    if (assignmentsCompleted >= 1) badges.push({ name: 'First Steps', icon: '🌟', desc: 'Submitted first assignment' });
    if (assignmentsCompleted >= 5) badges.push({ name: 'Dedicated', icon: '📚', desc: '5 assignments completed' });
    if (assignmentsCompleted >= 10) badges.push({ name: 'Scholar', icon: '🎓', desc: '10 assignments completed' });
    if (quizzesCompleted >= 1) badges.push({ name: 'Quiz Starter', icon: '🧠', desc: 'Completed first quiz' });
    if (quizzesCompleted >= 5) badges.push({ name: 'Quiz Master', icon: '🏆', desc: '5 quizzes completed' });
    if (perfectScores >= 1) badges.push({ name: 'Perfect Score', icon: '💎', desc: 'Got 100% on an assessment' });
    if (perfectScores >= 3) badges.push({ name: 'Flawless', icon: '👑', desc: '3 perfect scores' });
    if (totalXP >= 100) badges.push({ name: 'Rising Star', icon: '⭐', desc: 'Earned 100+ XP' });
    if (totalXP >= 500) badges.push({ name: 'Achiever', icon: '🔥', desc: 'Earned 500+ XP' });
    if (totalXP >= 1000) badges.push({ name: 'Legend', icon: '🐉', desc: 'Earned 1000+ XP' });

    // Level calculation
    const level = Math.floor(totalXP / 100) + 1;
    const xpForNextLevel = level * 100;
    const xpProgress = totalXP % 100;

    res.json({
      success: true,
      xp: {
        total: totalXP,
        level,
        xpForNextLevel,
        xpProgress,
        assignmentsCompleted,
        quizzesCompleted,
        perfectScores,
        avgPercentage: totalPossible > 0 ? Math.round((totalMarks / totalPossible) * 100) : 0,
        badges,
      },
    });
  } catch (error) {
    console.error('Get XP error:', error);
    res.status(500).json({ success: false, message: 'Error fetching XP data' });
  }
};

module.exports = { createAssignment, getAssignments, getAssignment, submitAssignment, gradeSubmission, submitQuiz, getStudentXP };
