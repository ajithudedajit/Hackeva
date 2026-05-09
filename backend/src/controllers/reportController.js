const User = require('../models/User');
const Course = require('../models/Course');
const Assignment = require('../models/Assignment');
const Attendance = require('../models/Attendance');
const Notification = require('../models/Notification');
const nodemailer = require('nodemailer');
const puppeteer = require('puppeteer');

// Gmail transporter using app password or demo account
const createTransporter = () => {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER || 'graamshiksha.reports@gmail.com',
      pass: process.env.EMAIL_PASS || '',
    },
  });
};

// Fallback: Ethereal (free test email that always works for demo)
const createEtherealTransporter = async () => {
  const testAccount = await nodemailer.createTestAccount();
  return {
    transporter: nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: { user: testAccount.user, pass: testAccount.pass },
    }),
    previewUrl: true,
  };
};

// Generate student report data
const generateReportData = async (studentId) => {
  const student = await User.findById(studentId).select('-password');
  if (!student) throw new Error('Student not found');

  // Get enrolled courses
  const courses = await Course.find({ students: studentId })
    .populate('teacher', 'name');

  // Get all assignments for those courses
  const courseIds = courses.map(c => c._id);
  const assignments = await Assignment.find({ course: { $in: courseIds } })
    .populate('course', 'title');

  // Calculate assignment stats
  let totalAssignments = assignments.length;
  let submitted = 0;
  let graded = 0;
  let totalMarksObtained = 0;
  let totalMarksPossible = 0;
  const assignmentDetails = [];

  for (const a of assignments) {
    const sub = a.submissions.find(s => s.student.toString() === studentId);
    if (sub) {
      submitted++;
      if (sub.isGraded) {
        graded++;
        totalMarksObtained += sub.marks || 0;
        totalMarksPossible += a.totalMarks || 100;
      }
      assignmentDetails.push({
        title: a.title,
        course: a.course?.title || 'N/A',
        status: sub.isGraded ? 'Graded' : 'Submitted',
        marks: sub.isGraded ? `${sub.marks}/${a.totalMarks}` : 'Pending',
        submittedAt: sub.submittedAt,
      });
    } else {
      assignmentDetails.push({
        title: a.title,
        course: a.course?.title || 'N/A',
        status: new Date(a.dueDate) < new Date() ? 'Overdue' : 'Pending',
        marks: '-',
        dueDate: a.dueDate,
      });
    }
  }

  // Get attendance
  const attendanceRecords = await Attendance.find({ 'records.student': studentId })
    .populate('course', 'title');

  let totalClasses = 0;
  let presentCount = 0;
  let absentCount = 0;
  let lateCount = 0;
  const attendanceByCourse = {};

  for (const rec of attendanceRecords) {
    const studentRec = rec.records.find(r => r.student.toString() === studentId);
    if (studentRec) {
      totalClasses++;
      const courseTitle = rec.course?.title || 'Unknown';
      if (!attendanceByCourse[courseTitle]) {
        attendanceByCourse[courseTitle] = { total: 0, present: 0, absent: 0, late: 0 };
      }
      attendanceByCourse[courseTitle].total++;
      if (studentRec.status === 'present') { presentCount++; attendanceByCourse[courseTitle].present++; }
      else if (studentRec.status === 'absent') { absentCount++; attendanceByCourse[courseTitle].absent++; }
      else if (studentRec.status === 'late') { lateCount++; attendanceByCourse[courseTitle].late++; }
    }
  }

  const attendancePct = totalClasses > 0 ? Math.round((presentCount / totalClasses) * 100) : 0;
  const avgMarks = totalMarksPossible > 0 ? Math.round((totalMarksObtained / totalMarksPossible) * 100) : 0;

  return {
    student: {
      name: student.name,
      email: student.email,
      college: student.college || 'N/A',
      department: student.department || 'N/A',
    },
    courses: courses.map(c => ({
      title: c.title,
      subject: c.subject,
      teacher: c.teacher?.name || 'N/A',
    })),
    assignments: {
      total: totalAssignments,
      submitted,
      pending: totalAssignments - submitted,
      graded,
      avgMarks,
      details: assignmentDetails,
    },
    attendance: {
      totalClasses,
      present: presentCount,
      absent: absentCount,
      late: lateCount,
      percentage: attendancePct,
      byCourse: attendanceByCourse,
    },
    generatedAt: new Date().toISOString(),
  };
};

// Build clean HTML email
const buildReportHTML = (report, teacherName) => {
  const { student, courses, assignments, attendance } = report;
  const date = new Date(report.generatedAt).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric',
  });

  const attendanceColor = attendance.percentage >= 75 ? '#10b981' : '#ef4444';
  const marksColor = assignments.avgMarks >= 60 ? '#10b981' : assignments.avgMarks >= 40 ? '#f59e0b' : '#ef4444';

  let courseRows = courses.map(c =>
    `<tr><td style="padding:8px 12px;border-bottom:1px solid #f1f5f9">${c.title}</td>
     <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9">${c.subject}</td>
     <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9">${c.teacher}</td></tr>`
  ).join('');

  let assignmentRows = assignments.details.slice(0, 10).map(a =>
    `<tr><td style="padding:6px 10px;border-bottom:1px solid #f1f5f9;font-size:13px">${a.title}</td>
     <td style="padding:6px 10px;border-bottom:1px solid #f1f5f9;font-size:13px">${a.course}</td>
     <td style="padding:6px 10px;border-bottom:1px solid #f1f5f9;font-size:13px;color:${a.status === 'Overdue' ? '#ef4444' : a.status === 'Graded' ? '#10b981' : '#f59e0b'}">${a.status}</td>
     <td style="padding:6px 10px;border-bottom:1px solid #f1f5f9;font-size:13px">${a.marks}</td></tr>`
  ).join('');

  let attendanceCourseRows = Object.entries(attendance.byCourse).map(([course, data]) => {
    const pct = data.total > 0 ? Math.round((data.present / data.total) * 100) : 0;
    return `<tr>
      <td style="padding:6px 10px;border-bottom:1px solid #f1f5f9;font-size:13px">${course}</td>
      <td style="padding:6px 10px;border-bottom:1px solid #f1f5f9;font-size:13px">${data.present}/${data.total}</td>
      <td style="padding:6px 10px;border-bottom:1px solid #f1f5f9;font-size:13px;color:${pct >= 75 ? '#10b981' : '#ef4444'};font-weight:700">${pct}%</td></tr>`;
  }).join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f1f5f9; margin: 0; padding: 20px; }
    .container { max-width: 700px; margin: 0 auto; background: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #4f46e5 0%, #06b6d4 100%); color: #ffffff; padding: 40px; position: relative; }
    .header h1 { margin: 0; font-size: 32px; font-weight: 900; letter-spacing: -1px; }
    .header p { margin: 5px 0 0; opacity: 0.8; font-weight: 500; }
    .content { padding: 40px; }
    .metrics { display: table; width: 100%; border-spacing: 15px 0; margin: 20px -15px; }
    .metric-card { display: table-cell; background: #f8fafc; padding: 20px; border-radius: 20px; text-align: center; border: 1px solid #e2e8f0; }
    .metric-value { font-size: 28px; font-weight: 900; color: #1e293b; display: block; }
    .metric-label { font-size: 11px; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 1px; }
    .student-info { background: #fdfdfd; border: 1px solid #f1f5f9; padding: 25px; border-radius: 20px; margin-bottom: 30px; }
    .student-info table { width: 100%; border-collapse: collapse; }
    .student-info td { padding: 5px 0; font-size: 14px; }
    .label { color: #94a3b8; font-weight: bold; text-transform: uppercase; font-size: 10px; width: 100px; }
    .value { color: #1e293b; font-weight: 700; }
    .section-title { font-size: 18px; font-weight: 800; color: #1e293b; margin: 40px 0 20px; display: flex; align-items: center; }
    .table { width: 100%; border-collapse: separate; border-spacing: 0 8px; }
    .table th { text-align: left; padding: 12px; color: #64748b; font-size: 11px; font-weight: 900; text-transform: uppercase; }
    .table td { padding: 15px 12px; background: #f8fafc; font-size: 14px; color: #334155; }
    .table tr td:first-child { border-radius: 12px 0 0 12px; font-weight: bold; }
    .table tr td:last-child { border-radius: 0 12px 12px 0; text-align: right; font-family: monospace; }
    .badge { padding: 4px 10px; border-radius: 8px; font-size: 10px; font-weight: 900; text-transform: uppercase; }
    .badge-success { background: #dcfce7; color: #166534; }
    .badge-warn { background: #fef9c3; color: #854d0e; }
    .badge-error { background: #fee2e2; color: #991b1b; }
    .footer { background: #f8fafc; padding: 30px; text-align: center; color: #94a3b8; font-size: 12px; border-top: 1px solid #e2e8f0; }
    .accent { color: #4f46e5; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Academic Report</h1>
      <p>Student Progress Verification • ${date}</p>
    </div>
    <div class="content">
      <div class="student-info">
        <table>
          <tr><td class="label">Student</td><td class="value">${student.name}</td></tr>
          <tr><td class="label">College</td><td class="value">${student.college}</td></tr>
          <tr><td class="label">Issued By</td><td class="value">${teacherName}</td></tr>
        </table>
      </div>

      <div class="metrics">
        <div class="metric-card">
          <span class="metric-value" style="color: ${attendanceColor}">${attendance.percentage}%</span>
          <span class="metric-label">Attendance</span>
        </div>
        <div class="metric-card">
          <span class="metric-value" style="color: ${marksColor}">${assignments.avgMarks}%</span>
          <span class="metric-label">Grade Avg</span>
        </div>
        <div class="metric-card">
          <span class="metric-value" style="color: #4f46e5">${assignments.submitted}/${assignments.total}</span>
          <span class="metric-label">Submission</span>
        </div>
      </div>

      <div class="section-title">📊 Curriculum Mastery</div>
      <table class="table">
        <thead><tr><th>Course</th><th>Subject</th><th>Status</th></tr></thead>
        <tbody>
          ${courses.map(c => `<tr><td>${c.title}</td><td>${c.subject}</td><td><span class="badge badge-success">Enrolled</span></td></tr>`).join('')}
        </tbody>
      </table>

      <div class="section-title">📝 Assignment Breakdown</div>
      <table class="table">
        <thead><tr><th>Task</th><th>Course</th><th>Score</th></tr></thead>
        <tbody>
          ${assignments.details.slice(0, 8).map(a => `
            <tr>
              <td>${a.title}</td>
              <td style="color: #64748b">${a.course}</td>
              <td class="accent">${a.marks}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
    <div class="footer">
      Generated by <strong>GraamShiksha Digital Platform</strong><br>
      Academic Excellence for Every Village<br>
      © 2026 GraamShiksha Platform • Automated Report
    </div>
  </div>
</body>
</html>`;
};

// @desc    Get student report data
// @route   GET /api/reports/student/:studentId
const getStudentReport = async (req, res) => {
  try {
    const report = await generateReportData(req.params.studentId);
    res.json({ success: true, report });
  } catch (error) {
    console.error('Report error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error generating report' });
  }
};

// @desc    Send student report to parent (notification + email with PDF)
// @route   POST /api/reports/send
const sendStudentReport = async (req, res) => {
  let browser = null;
  try {
    const { studentId, parentEmail } = req.body;
    const teacherName = req.user.name;
    const targetEmail = parentEmail || 'ajithuded78@gmail.com';

    // Generate report data & HTML
    const report = await generateReportData(studentId);
    const htmlContent = buildReportHTML(report, teacherName);

    // 1. Create notification for parent (if parent exists in system)
    const student = await User.findById(studentId);
    if (student?.parentId) {
      await Notification.create({
        recipient: student.parentId,
        sender: req.user.id,
        type: 'system',
        title: `Progress Report: ${student.name}`,
        message: `Attendance: ${report.attendance.percentage}% | Assignments: ${report.assignments.submitted}/${report.assignments.total} submitted | Avg Marks: ${report.assignments.avgMarks}%`,
        priority: report.attendance.percentage < 75 ? 'high' : 'medium',
      });
    }

    // 2. Generate PDF from HTML using Puppeteer
    console.log('📄 Generating PDF report...');
    browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-setuid-sandbox'] });
    const page = await browser.newPage();
    await page.setContent(htmlContent, { waitUntil: 'networkidle0' });
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '10mm', bottom: '10mm', left: '10mm', right: '10mm' },
    });
    await browser.close();
    browser = null;
    console.log(`✅ PDF generated: ${(pdfBuffer.length / 1024).toFixed(1)} KB`);

    const fileName = `GraamShiksha_Report_${report.student.name.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`;

    // 3. Send email with PDF attachment
    let emailResult = { sent: false };
    const hasGmailCreds = process.env.EMAIL_USER && process.env.EMAIL_PASS;
    console.log(`📧 Email config: USER=${process.env.EMAIL_USER || 'NOT SET'}, PASS=${hasGmailCreds ? 'SET' : 'NOT SET'}, TO=${targetEmail}`);

    const emailBody = `
      <div style="font-family:'Segoe UI',sans-serif;max-width:600px;margin:0 auto;padding:20px;">
        <div style="background:linear-gradient(135deg,#4f46e5,#06b6d4);border-radius:16px;padding:30px;color:white;text-align:center;margin-bottom:20px;">
          <h1 style="margin:0;font-size:24px;">🎓 GraamShiksha</h1>
          <p style="margin:8px 0 0;opacity:0.85;">Academic Progress Report</p>
        </div>
        <p style="color:#334155;font-size:15px;line-height:1.7;">Dear Parent/Guardian,</p>
        <p style="color:#334155;font-size:15px;line-height:1.7;">
          Please find attached the academic progress report for <strong>${report.student.name}</strong>.
        </p>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:20px;margin:20px 0;">
          <table style="width:100%;border-collapse:collapse;">
            <tr><td style="padding:6px 0;color:#64748b;font-size:13px;">📊 Attendance</td><td style="padding:6px 0;font-weight:700;text-align:right;color:${report.attendance.percentage >= 75 ? '#10b981' : '#ef4444'}">${report.attendance.percentage}%</td></tr>
            <tr><td style="padding:6px 0;color:#64748b;font-size:13px;">📝 Assignments</td><td style="padding:6px 0;font-weight:700;text-align:right;color:#4f46e5">${report.assignments.submitted}/${report.assignments.total} submitted</td></tr>
            <tr><td style="padding:6px 0;color:#64748b;font-size:13px;">🏆 Average Score</td><td style="padding:6px 0;font-weight:700;text-align:right;color:#06b6d4">${report.assignments.avgMarks}%</td></tr>
          </table>
        </div>
        <p style="color:#64748b;font-size:13px;">📎 The detailed PDF report is attached to this email.</p>
        <hr style="border:none;border-top:1px solid #e2e8f0;margin:20px 0;">
        <p style="color:#94a3b8;font-size:12px;text-align:center;">
          Sent by <strong>${teacherName}</strong> via GraamShiksha Platform<br>
          © ${new Date().getFullYear()} GraamShiksha · Education for Every Village
        </p>
      </div>
    `;

    const mailOptions = {
      subject: `📊 Academic Report: ${report.student.name} - GraamShiksha`,
      html: emailBody,
      attachments: [{
        filename: fileName,
        content: pdfBuffer,
        contentType: 'application/pdf',
      }],
    };

    if (hasGmailCreds) {
      try {
        const transporter = createTransporter();
        await transporter.verify();
        console.log('✅ Gmail SMTP verified');
        const info = await transporter.sendMail({
          from: `"GraamShiksha Reports" <${process.env.EMAIL_USER}>`,
          to: targetEmail,
          ...mailOptions,
        });
        console.log('✅ PDF report emailed via Gmail:', info.messageId);
        emailResult = { sent: true, to: targetEmail, mode: 'production', messageId: info.messageId };
      } catch (gmailErr) {
        console.error('❌ Gmail FAILED:', gmailErr.message);
        // Fallback to Ethereal
        try {
          const { transporter } = await createEtherealTransporter();
          const info = await transporter.sendMail({
            from: '"GraamShiksha Reports" <reports@graamshiksha.in>',
            to: targetEmail,
            ...mailOptions,
          });
          const preview = nodemailer.getTestMessageUrl(info);
          console.log('📧 Ethereal fallback preview:', preview);
          emailResult = { sent: true, to: targetEmail, preview, mode: 'demo', note: `Gmail error: ${gmailErr.message}` };
        } catch (ethErr) {
          emailResult = { sent: false, error: `Gmail: ${gmailErr.message}, Ethereal: ${ethErr.message}` };
        }
      }
    } else {
      try {
        const { transporter } = await createEtherealTransporter();
        const info = await transporter.sendMail({
          from: '"GraamShiksha Reports" <reports@graamshiksha.in>',
          to: targetEmail,
          ...mailOptions,
        });
        const preview = nodemailer.getTestMessageUrl(info);
        emailResult = { sent: true, to: targetEmail, preview, mode: 'demo', note: 'No Gmail credentials. Used Ethereal.' };
        console.log('📧 Report email preview:', preview);
      } catch (emailErr) {
        emailResult = { sent: false, error: emailErr.message };
      }
    }

    res.json({
      success: true,
      message: emailResult.mode === 'demo' ? 'Report generated (Demo Mode - check preview link)' : 'PDF report sent to ' + targetEmail,
      report,
      email: emailResult,
    });
  } catch (error) {
    if (browser) try { await browser.close(); } catch {}
    console.error('Send report error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error sending report' });
  }
};

// @desc    Get list of students (for teacher to pick from)
// @route   GET /api/reports/students
const getStudentsList = async (req, res) => {
  try {
    // Get students from teacher's courses
    const courses = await Course.find({ teacher: req.user.id }).populate('students', 'name email college department');
    const studentMap = {};
    for (const c of courses) {
      for (const s of c.students || []) {
        if (s?._id) studentMap[s._id.toString()] = {
          _id: s._id, name: s.name, email: s.email,
          college: s.college, department: s.department,
        };
      }
    }
    res.json({ success: true, students: Object.values(studentMap) });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching students' });
  }
};

module.exports = { getStudentReport, sendStudentReport, getStudentsList };
