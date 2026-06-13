const { useState, useEffect, useMemo, useRef } = React;

const defaultSubjects = [
  { name: 'Mathematics', marks: 88, total: 100 },
  { name: 'Physics', marks: 62, total: 100 },
  { name: 'Chemistry', marks: 59, total: 100 },
];

const gradeRules = (percentage) => {
  if (percentage >= 90) return { grade: 'A+', color: '#22c55e' };
  if (percentage >= 80) return { grade: 'A', color: '#06b6d4' };
  if (percentage >= 70) return { grade: 'B+', color: '#4f46e5' };
  if (percentage >= 60) return { grade: 'B', color: '#f59e0b' };
  if (percentage >= 50) return { grade: 'C', color: '#f97316' };
  return { grade: 'D', color: '#ef4444' };
};

const gradeFeedback = (subject) => {
  if (subject.marks >= 85) return `Excellent in ${subject.name}.`;
  if (subject.marks >= 60) return `Good progress in ${subject.name}.`;
  if (subject.marks >= 40) return `Focus on ${subject.name}.`;
  return `Needs improvement in ${subject.name}.`;
};

const getSuggestions = (weakSubjects) => {
  if (!weakSubjects.length) return ['Maintain consistency across all subjects.'];
  return weakSubjects.map((subject) => {
    const gap = Math.max(0, 40 - (subject.marks / subject.total) * 100);
    const hours = Math.ceil(gap / 5) + 2;
    return `Spend ${hours} extra study hours weekly on ${subject.name}.`;
  });
};

const App = () => {
  const [student, setStudent] = useState({ name: '', roll: '', attendance: 96 });
  const [subjects, setSubjects] = useState(defaultSubjects);
  const [theme, setTheme] = useState('light');
  const chartRefs = useRef({ bar: null, pie: null, line: null });

  useEffect(() => {
    const saved = localStorage.getItem('spa-data');
    const savedTheme = localStorage.getItem('spa-theme');
    if (saved) {
      const parsed = JSON.parse(saved);
      setStudent(parsed.student || student);
      setSubjects(parsed.subjects || defaultSubjects);
    }
    if (savedTheme) setTheme(savedTheme);
  }, []);

  useEffect(() => {
    document.body.className = theme === 'dark' ? 'dark' : '';
    localStorage.setItem('spa-theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('spa-data', JSON.stringify({ student, subjects }));
  }, [student, subjects]);

  const stats = useMemo(() => {
    const totalObtained = subjects.reduce((sum, s) => sum + Number(s.marks || 0), 0);
    const totalPossible = subjects.reduce((sum, s) => sum + Number(s.total || 0), 0);
    const percentage = totalPossible ? ((totalObtained / totalPossible) * 100).toFixed(1) : 0;
    const average = subjects.length ? (totalObtained / subjects.length).toFixed(1) : 0;
    const weakSubjects = subjects.filter((subject) => subject.total && subject.marks / subject.total < 0.4);
    return { totalObtained, totalPossible, percentage, average, weakSubjects };
  }, [subjects]);

  const grade = gradeRules(stats.percentage);
  const insights = subjects.map(gradeFeedback);
  const suggestions = getSuggestions(stats.weakSubjects);

  const updateSubject = (index, key, value) => {
    const next = [...subjects];
    next[index] = { ...next[index], [key]: key === 'name' ? value : Number(value) };
    setSubjects(next);
  };

  const addSubject = () => setSubjects([...subjects, { name: '', marks: 0, total: 100 }]);
  const removeSubject = (index) => setSubjects(subjects.filter((_, i) => i !== index));

  const chartData = {
    labels: subjects.map((subject) => subject.name || 'Subject'),
    datasets: [
      {
        label: 'Marks Obtained',
        data: subjects.map((subject) => Number(subject.marks || 0)),
        backgroundColor: subjects.map((subject) => (subject.total && subject.marks / subject.total < 0.4 ? '#ef4444' : '#4f46e5')),
        borderRadius: 14,
      },
    ],
  };

  const ratioData = {
    labels: subjects.map((subject) => subject.name || 'Subject'),
    datasets: [
      {
        data: subjects.map((subject) => Math.max(0, Number(subject.marks || 0))),
        backgroundColor: ['#4f46e5', '#06b6d4', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6'],
      },
    ],
  };

  const trendData = {
    labels: subjects.map((subject, index) => `S${index + 1}`),
    datasets: [
      {
        label: 'Performance Trend',
        data: subjects.map((subject) => Number(subject.marks || 0)),
        borderColor: '#06b6d4',
        backgroundColor: 'rgba(6, 182, 212, 0.18)',
        tension: 0.25,
        fill: true,
        pointRadius: 4,
      },
    ],
  };

  const downloadPdf = async () => {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ format: 'a4', unit: 'px' });
    const report = document.getElementById('report-card');
    if (!report) return;
    const canvas = await html2canvas(report, { scale: 2, backgroundColor: theme === 'dark' ? '#0b1220' : '#f8fbff' });
    const imgData = canvas.toDataURL('image/png');
    const imgWidth = 560;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    doc.addImage(imgData, 'PNG', 20, 20, imgWidth, imgHeight);
    doc.save(`${student.name || 'student'}-performance-report.pdf`);
  };

  const exportCsv = () => {
    const rows = [
      ['Student Name', student.name],
      ['Roll Number', student.roll],
      ['Attendance', `${student.attendance}%`],
      [],
      ['Subject', 'Marks', 'Total', 'Percentage'],
      ...subjects.map((subject) => [subject.name, subject.marks, subject.total, subject.total ? ((subject.marks / subject.total) * 100).toFixed(1) : '0']),
    ];
    const csv = rows.map((row) => row.map((cell) => `"${cell}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${student.name || 'student'}-data.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    const destroyChart = (chart) => {
      if (chart && chart.destroy) chart.destroy();
    };

    destroyChart(chartRefs.current.bar);
    destroyChart(chartRefs.current.pie);
    destroyChart(chartRefs.current.line);

    const barEl = document.getElementById('barChart');
    const pieEl = document.getElementById('pieChart');
    const lineEl = document.getElementById('lineChart');
    const barCtx = barEl && barEl.getContext('2d');
    const pieCtx = pieEl && pieEl.getContext('2d');
    const lineCtx = lineEl && lineEl.getContext('2d');

    if (barCtx) {
      chartRefs.current.bar = new Chart(barCtx, {
        type: 'bar',
        data: chartData,
        options: {
          responsive: true,
          plugins: {
            legend: { display: false },
            tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}: ${ctx.parsed.y}` } },
          },
        },
      });
    }
    if (pieCtx) {
      chartRefs.current.pie = new Chart(pieCtx, {
        type: 'pie',
        data: ratioData,
        options: { responsive: true, plugins: { legend: { position: 'bottom' } } },
      });
    }
    if (lineCtx) {
      chartRefs.current.line = new Chart(lineCtx, {
        type: 'line',
        data: trendData,
        options: {
          responsive: true,
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true, max: 100 } },
        },
      });
    }

    return () => {
      destroyChart(chartRefs.current.bar);
      destroyChart(chartRefs.current.pie);
      destroyChart(chartRefs.current.line);
    };
  }, [subjects]);

  const simulatedRank = Math.max(1, Math.min(50, Math.round((100 - stats.percentage) / 2 + Math.random() * 5)));

  return (
    <div className="app-shell">
      <div className="header">
        <div className="title-block">
          <h1>Student Performance Analyzer</h1>
          <p>Visualize marks, detect weak subjects, and generate recommendations with a modern education dashboard.</p>
        </div>
        <div className="top-nav">
          <button className="button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
            {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          </button>
          <button className="pill" onClick={downloadPdf}>Download Report</button>
          <button className="pill" onClick={exportCsv}>Export CSV</button>
        </div>
      </div>

      <div className="panel" id="report-card">
        <div className="grid-3">
          <div className="card">
            <strong>{stats.totalObtained}/{stats.totalPossible}</strong>
            <span>Total Marks Obtained</span>
          </div>
          <div className="card">
            <strong>{stats.percentage}%</strong>
            <span>Overall Percentage</span>
          </div>
          <div className="card">
            <strong style={{ color: grade.color }}>{grade.grade}</strong>
            <span>Calculated Grade</span>
          </div>
          <div className="card">
            <strong>{stats.average}</strong>
            <span>Average Score</span>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="form-grid">
          <div className="form-field">
            <label>Student Name</label>
            <input type="text" value={student.name} onChange={(e) => setStudent({ ...student, name: e.target.value })} placeholder="Enter full name" />
          </div>
          <div className="form-field">
            <label>Roll Number</label>
            <input type="text" value={student.roll} onChange={(e) => setStudent({ ...student, roll: e.target.value })} placeholder="Enter roll number" />
          </div>
          <div className="form-field">
            <label>Attendance (%)</label>
            <input type="number" min="0" max="100" value={student.attendance} onChange={(e) => setStudent({ ...student, attendance: Number(e.target.value) })} />
          </div>
          <div className="form-field">
            <label className="small-text">Add Subjects</label>
            <button className="button" style={{ width: '100%' }} onClick={addSubject}>Add New Subject</button>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="subject-row-header">
          <span>Subject</span>
          <span>Marks</span>
          <span>Total</span>
          <span>Action</span>
        </div>
        <div className="subject-list">
          {subjects.map((subject, index) => {
            const weak = subject.total ? subject.marks / subject.total < 0.4 : false;
            return (
              <div className="subject-item" key={`subject-${index}`}>
                <input type="text" value={subject.name} onChange={(e) => updateSubject(index, 'name', e.target.value)} placeholder="Subject name" />
                <input type="number" min="0" max="100" value={subject.marks} onChange={(e) => updateSubject(index, 'marks', e.target.value)} />
                <input type="number" min="1" max="200" value={subject.total} onChange={(e) => updateSubject(index, 'total', e.target.value)} />
                <button className="pill" onClick={() => removeSubject(index)}>Remove</button>
                {weak ? <span className="weak">Weak</span> : null}
              </div>
            );
          })}
        </div>
      </div>

      <div className="panel charts-grid">
        <div className="chart-card">
          <h2>Subject Performance</h2>
          <canvas id="barChart" />
        </div>
        <div className="chart-card">
          <h2>Contribution & Trend</h2>
          <canvas id="pieChart" style={{ marginBottom: '18px' }} />
          <canvas id="lineChart" />
        </div>
      </div>

      <div className="panel">
        <div className="grid-3">
          <div className="card">
            <strong>{stats.weakSubjects.length}</strong>
            <span>Weak Subjects Detected</span>
          </div>
          <div className="card">
            <strong>{simulatedRank}</strong>
            <span>Rank Simulation</span>
          </div>
          <div className="card">
            <strong>{student.attendance}%</strong>
            <span>Attendance Rate</span>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="tag-list">
          <div className="tag">
            <h3>AI Insights</h3>
            {insights.map((line, index) => <p key={index} className="small-text">{line}</p>)}
          </div>
          <div className="tag">
            <h3>Recommendations</h3>
            <div className="suggestions">
              {suggestions.map((item, index) => (
                <div key={index} className="suggestion">
                  <span>{item}</span>
                  <strong>{stats.weakSubjects.length ? 'Action' : 'Keep going'}</strong>
                </div>
              ))}
            </div>
          </div>
          {stats.weakSubjects.length ? (
            <div className="tag alert">
              <strong>Weak subjects:</strong> {stats.weakSubjects.map((s) => s.name || 'Unnamed').join(', ')}. Focus on one topic at a time and review previous assessments.
            </div>
          ) : (
            <div className="tag">
              <strong>Great work!</strong> No weak subjects detected. Keep improving by tracking progress weekly.
            </div>
          )}
        </div>
      </div>

      <div className="footer">
        <span>Home | Marks Entry | Analytics Dashboard | Reports | Settings</span>
        <span>Saved automatically in Local Storage</span>
      </div>
    </div>
  );
};

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
