const PDFDocument = require('pdfkit');

/**
 * Generates a professional PDF scorecard stream
 * @param {Object} data - { attempt, user, test, rank, percentile }
 * @param {Stream} res - HTTP response stream
 */
const generateScorecardPDF = (data, res) => {
  const { attempt, user, test, rank, percentile } = data;

  const doc = new PDFDocument({
    size: 'A4',
    margin: 40,
    info: {
      Title: `Scorecard - ${test.title} - ${user.name}`,
      Author: 'QuizMaster Examination Authority',
    },
  });

  doc.pipe(res);

  // Background frame
  doc.rect(20, 20, 555, 802).strokeColor('#e2e8f0').lineWidth(2).stroke();

  // Header Banner
  doc.rect(22, 22, 551, 80).fill('#1e1b4b');

  doc.fillColor('#ffffff').fontSize(22).font('Helvetica-Bold');
  doc.text('QUIZMASTER EXAMINATION PLATFORM', 40, 42, { align: 'center' });

  doc.fontSize(11).font('Helvetica');
  doc.fillColor('#c7d2fe').text('OFFICIAL CANDIDATE SCORECARD & PERFORMANCE REPORT', 40, 72, {
    align: 'center',
    characterSpacing: 1,
  });

  // Candidate Details Section
  let yPos = 120;
  doc.rect(40, yPos, 515, 75).fillAndStroke('#f8fafc', '#cbd5e1');

  doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(11);
  doc.text('CANDIDATE DETAILS', 55, yPos + 12);

  doc.font('Helvetica').fontSize(10).fillColor('#334155');
  doc.text(`Candidate Name: ${user.name}`, 55, yPos + 32);
  doc.text(`Email Address: ${user.email}`, 55, yPos + 48);

  const examDate = attempt.submittedAt
    ? new Date(attempt.submittedAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'N/A';

  doc.text(`Test Name: ${test.title}`, 320, yPos + 32);
  doc.text(`Submitted On: ${examDate}`, 320, yPos + 48);

  // Performance Summary Cards
  yPos = 215;

  // Box 1: Score
  doc.rect(40, yPos, 120, 70).fillAndStroke('#e0e7ff', '#6366f1');
  doc.fillColor('#4338ca').font('Helvetica').fontSize(9).text('TOTAL SCORE', 45, yPos + 10, { align: 'center', width: 110 });
  doc.font('Helvetica-Bold').fontSize(20).text(`${attempt.score} / ${attempt.maxScore}`, 45, yPos + 28, { align: 'center', width: 110 });

  // Box 2: Percentage
  doc.rect(170, yPos, 120, 70).fillAndStroke('#ecfdf5', '#10b981');
  doc.fillColor('#065f46').font('Helvetica').fontSize(9).text('PERCENTAGE', 175, yPos + 10, { align: 'center', width: 110 });
  doc.font('Helvetica-Bold').fontSize(20).text(`${attempt.percentage}%`, 175, yPos + 28, { align: 'center', width: 110 });

  // Box 3: Rank
  doc.rect(300, yPos, 120, 70).fillAndStroke('#fef3c7', '#f59e0b');
  doc.fillColor('#92400e').font('Helvetica').fontSize(9).text('RANK', 305, yPos + 10, { align: 'center', width: 110 });
  doc.font('Helvetica-Bold').fontSize(20).text(`#${rank || 1}`, 305, yPos + 28, { align: 'center', width: 110 });

  // Box 4: Percentile
  doc.rect(430, yPos, 120, 70).fillAndStroke('#f1f5f9', '#64748b');
  doc.fillColor('#334155').font('Helvetica').fontSize(9).text('PERCENTILE', 435, yPos + 10, { align: 'center', width: 110 });
  doc.font('Helvetica-Bold').fontSize(20).text(`${percentile || 0}%`, 435, yPos + 28, { align: 'center', width: 110 });

  // Answer Breakdown Table
  yPos = 310;
  doc.font('Helvetica-Bold').fontSize(12).fillColor('#0f172a').text('Answer Breakdown', 40, yPos);

  yPos += 18;
  doc.rect(40, yPos, 515, 26).fill('#334155');
  doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(9);
  doc.text('METRIC', 55, yPos + 8);
  doc.text('COUNT', 220, yPos + 8);
  doc.text('REMARKS', 360, yPos + 8);

  const metrics = [
    { label: 'Correct Answers', count: attempt.correctCount, remark: 'Awarded positive marks', color: '#16a34a' },
    { label: 'Incorrect Answers', count: attempt.incorrectCount, remark: `Negative penalty applied (${test.negativeMarks || 0}/q)`, color: '#dc2626' },
    { label: 'Unanswered Questions', count: attempt.unansweredCount, remark: '0 marks awarded', color: '#64748b' },
    { label: 'Integrity: Tab Switches Logged', count: attempt.tabSwitches || 0, remark: (attempt.tabSwitches || 0) > 0 ? 'Recorded during active exam' : 'Clean session', color: '#854d0e' },
  ];

  metrics.forEach((m, idx) => {
    const rowY = yPos + 26 + idx * 24;
    const bg = idx % 2 === 0 ? '#f8fafc' : '#ffffff';
    doc.rect(40, rowY, 515, 24).fill(bg);
    doc.fillColor(m.color).font('Helvetica-Bold').fontSize(9).text(m.label, 55, rowY + 7);
    doc.fillColor('#0f172a').font('Helvetica').fontSize(9).text(String(m.count), 220, rowY + 7);
    doc.fillColor('#475569').text(m.remark, 360, rowY + 7);
  });

  // Topic Performance Table
  yPos = 450;
  doc.font('Helvetica-Bold').fontSize(12).fillColor('#0f172a').text('Topic-Wise Mastery & Accuracy', 40, yPos);

  yPos += 18;
  doc.rect(40, yPos, 515, 26).fill('#4f46e5');
  doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(9);
  doc.text('TOPIC', 55, yPos + 8);
  doc.text('TOTAL', 210, yPos + 8);
  doc.text('CORRECT', 280, yPos + 8);
  doc.text('INCORRECT', 360, yPos + 8);
  doc.text('ACCURACY', 450, yPos + 8);

  const topicStats = attempt.topicStats || [];
  if (topicStats.length === 0) {
    const rowY = yPos + 26;
    doc.rect(40, rowY, 515, 24).fill('#f8fafc');
    doc.fillColor('#64748b').font('Helvetica').fontSize(9).text('No topic statistics recorded.', 55, rowY + 7);
  } else {
    topicStats.forEach((t, idx) => {
      const rowY = yPos + 26 + idx * 22;
      const bg = idx % 2 === 0 ? '#f8fafc' : '#ffffff';
      doc.rect(40, rowY, 515, 22).fill(bg);
      doc.fillColor('#0f172a').font('Helvetica').fontSize(9).text(t.topic, 55, rowY + 6);
      doc.text(String(t.total), 210, rowY + 6);
      doc.fillColor('#16a34a').text(String(t.correct), 280, rowY + 6);
      doc.fillColor('#dc2626').text(String(t.incorrect), 360, rowY + 6);
      doc.fillColor('#4f46e5').font('Helvetica-Bold').text(`${t.accuracy}%`, 450, rowY + 6);
    });
  }

  // Footer & Verification note
  doc.rect(40, 740, 515, 45).fillAndStroke('#f1f5f9', '#cbd5e1');
  doc.font('Helvetica-Bold').fontSize(8).fillColor('#334155').text('VERIFICATION & EXAMINATION INTEGRITY NOTICE', 50, 748);
  doc.font('Helvetica').fontSize(7.5).fillColor('#64748b').text(
    `This report is digitally generated by QuizMaster Examination Platform. Attempt ID: ${attempt._id}. ` +
    `Scores were graded server-side using cryptographic timestamps. Validated on ${new Date().toUTCString()}.`,
    50,
    760,
    { width: 495 }
  );

  doc.end();
};

module.exports = { generateScorecardPDF };
