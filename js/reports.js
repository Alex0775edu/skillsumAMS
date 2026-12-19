/**
 * SkillSum Innovations - Attendance Management System
 * Advanced Reporting & Analytics Engine (PDF, Excel, CSV, Print)
 */

const SkillSumReports = (function() {
  const BRAND = {
    name: 'SkillSum Innovations',
    product: 'SkillSum Attendance Management System',
    website: 'https://skillsum.in',
    tagline: 'Innovate. Build. Grow.',
    slogan: 'Building Mastery & Success.',
    logo: 'images/logo/skillsum_logo.png'
  };

  /**
   * Calculate attendance summary for a given student over a date range
   */
  function calculateStudentStats(student, attendance, startDate, endDate) {
    let totalSessions = 0;
    let presentCount = 0;
    let absentCount = 0;
    let lateCount = 0;
    let halfDayCount = 0;
    let leaveCount = 0;
    let wfhCount = 0;
    let holidayCount = 0;

    const dates = getDatesList(startDate, endDate);
    dates.forEach(d => {
      const dayRec = attendance[d] && attendance[d][student.rollNo];
      if (dayRec) {
        ['morning', 'afternoon', 'evening', 'night', 'general'].forEach(session => {
          const status = dayRec[session];
          if (status) {
            totalSessions++;
            if (status === 'present') presentCount++;
            else if (status === 'wfh') wfhCount++;
            else if (status === 'absent') absentCount++;
            else if (status === 'late') lateCount++;
            else if (status === 'halfday') halfDayCount++;
            else if (status === 'leave') leaveCount++;
            else if (status === 'holiday') holidayCount++;
          }
        });
      }
    });

    // Exclude holidays and approved leaves from denominator so authorized leaves do not penalize percentage
    const validRequiredSessions = totalSessions - holidayCount;
    const effectiveDenominator = validRequiredSessions - leaveCount;
    let percentage = 0;
    if (effectiveDenominator > 0) {
      const score = presentCount + wfhCount + (lateCount * 0.8) + (halfDayCount * 0.5);
      percentage = Math.min(100, Math.max(0, Math.round((score / effectiveDenominator) * 100)));
    } else if (leaveCount > 0 && absentCount === 0) {
      percentage = 100;
    } else if (validRequiredSessions > 0) {
      percentage = 0;
    }

    return {
      rollNo: student.rollNo,
      name: student.name,
      classId: student.classId || student.class || 'N/A',
      branchId: student.branch || student.branchId || 'Main Campus',
      totalSessions,
      presentCount,
      absentCount,
      lateCount,
      halfDayCount,
      leaveCount,
      wfhCount,
      holidayCount,
      percentage
    };
  }

  function getDatesList(startDate, endDate) {
    if (!startDate) return [];
    if (!endDate) endDate = startDate;
    if (startDate > endDate) {
      const tmp = startDate;
      startDate = endDate;
      endDate = tmp;
    }
    const dates = [];
    const [sy, sm, sd] = startDate.split('-').map(Number);
    const [ey, em, ed] = endDate.split('-').map(Number);
    if (!sy || !sm || !sd || !ey || !em || !ed) return [startDate];

    let cur = new Date(Date.UTC(sy, sm - 1, sd, 12, 0, 0));
    const end = new Date(Date.UTC(ey, em - 1, ed, 12, 0, 0));
    while (cur <= end) {
      const y = cur.getUTCFullYear();
      const m = String(cur.getUTCMonth() + 1).padStart(2, '0');
      const d = String(cur.getUTCDate()).padStart(2, '0');
      dates.push(`${y}-${m}-${d}`);
      cur.setUTCDate(cur.getUTCDate() + 1);
    }
    return dates;
  }

  /**
   * Build report data based on type
   */
  function generateReportDataset(type, students, attendance, startDate, endDate, options = {}) {
    const dates = getDatesList(startDate, endDate);
    let rows = [];
    const threshold = options.threshold || 75;
    const filterClass = options.classId || 'all';
    const filterBranch = options.branch || 'all';
    const targetMember = (options.memberRoll || '').toLowerCase().trim();

    let filteredStudents = students;
    if (filterBranch !== 'all') {
      filteredStudents = filteredStudents.filter(s => (s.branch === filterBranch) || (!s.branch && filterBranch === 'Main Campus'));
    }
    if (filterClass !== 'all') {
      filteredStudents = filteredStudents.filter(s => (s.classId === filterClass) || (s.class === filterClass));
    }
    if (targetMember) {
      filteredStudents = filteredStudents.filter(s => 
        (s.rollNo && s.rollNo.toLowerCase().includes(targetMember)) || 
        (s.name && s.name.toLowerCase().includes(targetMember))
      );
    }

    if (type === 'daily') {
      const targetDate = startDate;
      filteredStudents.forEach(s => {
        const rec = (attendance[targetDate] && attendance[targetDate][s.rollNo]) || {};
        const morningStatus = rec.morning || 'Not Marked';
        const eveningStatus = rec.evening || 'Not Marked';
        let status = 'NOT MARKED';
        if (rec.morning && rec.evening) {
          status = (rec.morning === rec.evening ? rec.morning : `${rec.morning} / ${rec.evening}`).toUpperCase();
        } else if (rec.morning) {
          status = rec.morning.toUpperCase();
        } else if (rec.evening) {
          status = rec.evening.toUpperCase();
        }
        rows.push({
          date: targetDate,
          rollNo: s.rollNo,
          name: s.name,
          branch: s.branch || 'Main Campus',
          classId: s.classId || s.class || 'N/A',
          status,
          morning: morningStatus.toUpperCase(),
          morningTime: rec.morningTime || '-',
          evening: eveningStatus.toUpperCase(),
          eveningTime: rec.eveningTime || '-'
        });
      });
    } else if (type === 'weekly' || type === 'monthly') {
      // Periodic rollup
      filteredStudents.forEach(s => {
        const stats = calculateStudentStats(s, attendance, startDate, endDate);
        rows.push({
          period: `${startDate} to ${endDate}`,
          rollNo: s.rollNo,
          name: s.name,
          branch: s.branch || 'Main Campus',
          classId: s.classId || s.class || 'N/A',
          totalSessions: stats.totalSessions,
          present: stats.presentCount,
          wfh: stats.wfhCount,
          absent: stats.absentCount,
          late: stats.lateCount,
          halfDay: stats.halfDayCount,
          leaves: stats.leaveCount,
          turnoutRate: `${stats.percentage}%`
        });
      });
    } else if (type === 'individual' || type === 'employee') {
      // Day-by-day chronological audit for filtered member(s)
      dates.forEach(d => {
        filteredStudents.forEach(s => {
          const rec = (attendance[d] && attendance[d][s.rollNo]) || {};
          const hasRecord = rec.morning || rec.evening;
          if (hasRecord) {
            let status = 'NOT MARKED';
            if (rec.morning && rec.evening) {
              status = (rec.morning === rec.evening ? rec.morning : `${rec.morning} / ${rec.evening}`).toUpperCase();
            } else if (rec.morning) {
              status = rec.morning.toUpperCase();
            } else if (rec.evening) {
              status = rec.evening.toUpperCase();
            }
            rows.push({
              date: d,
              rollNo: s.rollNo,
              name: s.name,
              branch: s.branch || 'Main Campus',
              classId: s.classId || s.class || 'N/A',
              status,
              morningStatus: (rec.morning || 'Not Marked').toUpperCase(),
              morningTime: rec.morningTime || '-',
              eveningStatus: (rec.evening || 'Not Marked').toUpperCase(),
              eveningTime: rec.eveningTime || '-'
            });
          }
        });
      });
    } else if (type === 'branch') {
      // Branch-level statistical rollup
      const branchMap = {};
      filteredStudents.forEach(s => {
        const br = s.branch || 'Main Campus';
        if (!branchMap[br]) {
          branchMap[br] = { branch: br, members: 0, totalSessions: 0, present: 0, wfh: 0, absent: 0, late: 0, halfDay: 0, leaves: 0 };
        }
        branchMap[br].members++;
        const stats = calculateStudentStats(s, attendance, startDate, endDate);
        branchMap[br].totalSessions += stats.totalSessions;
        branchMap[br].present += stats.presentCount;
        branchMap[br].wfh += stats.wfhCount;
        branchMap[br].absent += stats.absentCount;
        branchMap[br].late += stats.lateCount;
        branchMap[br].halfDay += stats.halfDayCount;
        branchMap[br].leaves += stats.leaveCount;
      });

      Object.values(branchMap).forEach(b => {
        const score = b.present + b.wfh + (b.late * 0.8) + (b.halfDay * 0.5) + b.leaves;
        const pct = b.totalSessions > 0 ? Math.round((score / b.totalSessions) * 100) : 0;
        rows.push({
          branch: b.branch,
          totalMembers: b.members,
          totalSessions: b.totalSessions,
          presentCount: b.present,
          wfhCount: b.wfh,
          absentCount: b.absent,
          lateCount: b.late,
          turnoutRate: `${pct}%`
        });
      });
    } else if (type === 'class' || type === 'department') {
      // Group-level statistical rollup
      const groupMap = {};
      filteredStudents.forEach(s => {
        const grp = s.classId || s.class || 'Unassigned';
        if (!groupMap[grp]) {
          groupMap[grp] = { group: grp, members: 0, totalSessions: 0, present: 0, wfh: 0, absent: 0, late: 0 };
        }
        groupMap[grp].members++;
        const stats = calculateStudentStats(s, attendance, startDate, endDate);
        groupMap[grp].totalSessions += stats.totalSessions;
        groupMap[grp].present += stats.presentCount;
        groupMap[grp].wfh += stats.wfhCount;
        groupMap[grp].absent += stats.absentCount;
        groupMap[grp].late += stats.lateCount;
      });

      Object.values(groupMap).forEach(g => {
        const score = g.present + g.wfh + (g.late * 0.8);
        const pct = g.totalSessions > 0 ? Math.round((score / g.totalSessions) * 100) : 0;
        rows.push({
          groupName: g.group,
          enrolledCount: g.members,
          totalSessions: g.totalSessions,
          presentCount: g.present,
          wfhCount: g.wfh,
          absentCount: g.absent,
          turnoutPercentage: `${pct}%`
        });
      });
    } else if (type === 'batch' || type === 'section') {
      // Sub-group statistical rollup
      const batchMap = {};
      filteredStudents.forEach(s => {
        const bch = s.batch || 'Default';
        if (!batchMap[bch]) {
          batchMap[bch] = { batch: bch, members: 0, totalSessions: 0, present: 0, absent: 0 };
        }
        batchMap[bch].members++;
        const stats = calculateStudentStats(s, attendance, startDate, endDate);
        batchMap[bch].totalSessions += stats.totalSessions;
        batchMap[bch].present += stats.presentCount + stats.wfhCount;
        batchMap[bch].absent += stats.absentCount;
      });

      Object.values(batchMap).forEach(b => {
        const pct = b.totalSessions > 0 ? Math.round((b.present / b.totalSessions) * 100) : 0;
        rows.push({
          batchOrSection: b.batch,
          members: b.members,
          sessions: b.totalSessions,
          present: b.present,
          absent: b.absent,
          turnoutRate: `${pct}%`
        });
      });
    } else if (type === 'wfh') {
      // Remote / Work from home audit
      dates.forEach(d => {
        filteredStudents.forEach(s => {
          const rec = attendance[d] && attendance[d][s.rollNo];
          if (rec && (rec.morning === 'wfh' || rec.evening === 'wfh')) {
            rows.push({
              date: d,
              rollNo: s.rollNo,
              name: s.name,
              branch: s.branch || 'Main Campus',
              classId: s.classId || s.class || 'N/A',
              session: rec.morning === 'wfh' ? 'Morning' : 'Evening',
              verifiedOffSite: 'YES'
            });
          }
        });
      });
    } else if (type === 'defaulter') {
      filteredStudents.forEach(s => {
        const stats = calculateStudentStats(s, attendance, startDate, endDate);
        if (stats.percentage < threshold) {
          rows.push({
            rollNo: s.rollNo,
            name: s.name,
            branch: s.branch || 'Main Campus',
            classId: s.classId || s.class || 'N/A',
            totalSessions: stats.totalSessions,
            present: stats.presentCount,
            wfh: stats.wfhCount,
            absent: stats.absentCount,
            late: stats.lateCount,
            leaves: stats.leaveCount,
            percentage: `${stats.percentage}%`,
            status: 'ACTION REQUIRED (<' + threshold + '%)'
          });
        }
      });
    } else if (type === 'absentee') {
      dates.forEach(d => {
        filteredStudents.forEach(s => {
          const rec = attendance[d] && attendance[d][s.rollNo];
          if (rec && (rec.morning === 'absent' || rec.evening === 'absent')) {
            rows.push({
              date: d,
              rollNo: s.rollNo,
              name: s.name,
              branch: s.branch || 'Main Campus',
              classId: s.classId || s.class || 'N/A',
              morning: (rec.morning || '-').toUpperCase(),
              evening: (rec.evening || '-').toUpperCase()
            });
          }
        });
      });
    } else if (type === 'late') {
      dates.forEach(d => {
        filteredStudents.forEach(s => {
          const rec = attendance[d] && attendance[d][s.rollNo];
          if (rec && (rec.morning === 'late' || rec.evening === 'late')) {
            rows.push({
              date: d,
              rollNo: s.rollNo,
              name: s.name,
              branch: s.branch || 'Main Campus',
              classId: s.classId || s.class || 'N/A',
              session: rec.morning === 'late' ? 'Morning' : 'Evening',
              time: rec.morningTime || rec.eveningTime || 'Late Entry'
            });
          }
        });
      });
    } else {
      // Comprehensive summary / range report
      filteredStudents.forEach(s => {
        const stats = calculateStudentStats(s, attendance, startDate, endDate);
        rows.push({
          rollNo: s.rollNo,
          name: s.name,
          branch: s.branch || 'Main Campus',
          classId: s.classId || s.class || 'N/A',
          totalSessions: stats.totalSessions,
          present: stats.presentCount,
          wfh: stats.wfhCount,
          absent: stats.absentCount,
          late: stats.lateCount,
          halfDay: stats.halfDayCount,
          leaves: stats.leaveCount,
          percentage: `${stats.percentage}%`
        });
      });
    }

    return rows;
  }

  return {
    generateReportDataset,
    calculateStudentStats,

    /**
     * Export to Excel (.xlsx) with SkillSum metadata
     */
    exportToExcel(data, reportName, startDate, endDate) {
      if (!data || data.length === 0) {
        alert('No data available to export for selected criteria.');
        return;
      }

      if (typeof XLSX === 'undefined') {
        alert('SheetJS (XLSX) library not available. Please check internet connection.');
        return;
      }

      const worksheet = XLSX.utils.json_to_sheet(data);
      // Auto-size columns
      const colWidths = Object.keys(data[0] || {}).map(key => ({
        wch: Math.max(key.length, 14)
      }));
      worksheet['!cols'] = colWidths;

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'SkillSum Report');

      const filename = `SkillSum_${reportName.replace(/\s+/g, '_')}_${startDate}_to_${endDate}.xlsx`;
      const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      if (typeof SkillSumUtils !== 'undefined' && SkillSumUtils.downloadOrSaveFile) {
        const b64 = XLSX.write(workbook, { bookType: 'xlsx', type: 'base64' });
        SkillSumUtils.downloadOrSaveFile(b64, filename, mime);
      } else {
        XLSX.writeFile(workbook, filename);
      }
    },

    /**
     * Export to CSV
     */
    exportToCSV(data, reportName, startDate, endDate) {
      if (!data || data.length === 0) {
        alert('No data available to export.');
        return;
      }

      const headers = Object.keys(data[0]);
      let csvContent = headers.join(',') + '\n';

      data.forEach(row => {
        const line = headers.map(h => {
          let cell = row[h] === undefined || row[h] === null ? '' : String(row[h]);
          if (cell.includes(',') || cell.includes('"') || cell.includes('\n')) {
            cell = `"${cell.replace(/"/g, '""')}"`;
          }
          return cell;
        }).join(',');
        csvContent += line + '\n';
      });

      const filename = `SkillSum_${reportName.replace(/\s+/g, '_')}_${startDate}_to_${endDate}.csv`;
      const b64 = btoa(unescape(encodeURIComponent(csvContent)));
      if (typeof SkillSumUtils !== 'undefined' && SkillSumUtils.downloadOrSaveFile) {
        SkillSumUtils.downloadOrSaveFile(b64, filename, 'text/csv');
      } else {
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }
    },

    /**
     * Export to PDF with SkillSum Branding
     */
    exportToPDF(data, title, startDate, endDate, instituteName) {
      if (!data || data.length === 0) {
        alert('No data to export.');
        return;
      }

      const container = document.createElement('div');
      container.id = 'skillsum-pdf-temp';
      container.style.padding = '30px';
      container.style.fontFamily = "'Plus Jakarta Sans', sans-serif";
      container.style.color = '#032149';
      container.style.background = '#ffffff';

      function escapeHTML(str) {
        if (str === null || str === undefined) return '';
        return String(str)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#039;');
      }

      // Header with SkillSum Official Logo and Brand Identity
      let headersHtml = Object.keys(data[0]).map(h => `<th style="border: 1px solid #d1fae5; background: #ecfdf5; color: #047857; padding: 8px 10px; font-size: 11px; text-transform: uppercase;">${escapeHTML(h)}</th>`).join('');
      
      let rowsHtml = data.map((row, idx) => {
        const bg = idx % 2 === 0 ? '#ffffff' : '#fbfbf7';
        const cells = Object.keys(data[0]).map(k => `<td style="border: 1px solid #e5e9e6; padding: 7px 10px; font-size: 11px;">${escapeHTML(row[k])}</td>`).join('');
        return `<tr style="background: ${bg};">${cells}</tr>`;
      }).join('');

      container.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #059669; padding-bottom: 15px; margin-bottom: 20px;">
          <div>
            <img src="${BRAND.logo}" alt="SkillSum Innovations Logo" style="height: 50px; object-fit: contain;">
            <div style="font-size: 11px; color: #047857; font-weight: 700; margin-top: 4px;">${BRAND.tagline} &bull; ${BRAND.slogan}</div>
          </div>
          <div style="text-align: right;">
            <h2 style="margin: 0; font-size: 18px; color: #032149;">${BRAND.product}</h2>
            <div style="font-size: 13px; font-weight: 600; color: #059669;">${instituteName || 'SkillSum Academy'}</div>
            <div style="font-size: 11px; color: #64748b;">Generated: ${new Date().toLocaleDateString()} | ${BRAND.website}</div>
          </div>
        </div>

        <div style="background: #fbfbf7; border: 1px solid #e5e9e6; border-radius: 8px; padding: 12px 18px; margin-bottom: 20px; display: flex; justify-content: space-between;">
          <div><strong>Report:</strong> ${title}</div>
          <div><strong>Period:</strong> ${startDate} to ${endDate}</div>
          <div><strong>Total Records:</strong> ${data.length}</div>
        </div>

        <table style="width: 100%; border-collapse: collapse; text-align: left; margin-bottom: 30px;">
          <thead><tr>${headersHtml}</tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>

        <div style="display: flex; justify-content: space-between; margin-top: 50px; padding-top: 20px; font-size: 12px;">
          <div style="text-align: center; border-top: 1px solid #94a3b8; width: 180px; padding-top: 5px;">Teacher Signature</div>
          <div style="text-align: center; border-top: 1px solid #94a3b8; width: 180px; padding-top: 5px;">Principal / Admin Signature</div>
        </div>

        <div style="text-align: center; font-size: 10px; color: #94a3b8; margin-top: 40px; border-top: 1px solid #eee; padding-top: 10px;">
          SkillSum Attendance Management System &bull; Official Product of SkillSum Innovations &bull; https://skillsum.in
        </div>
      `;

      document.body.appendChild(container);

      if (typeof html2pdf !== 'undefined') {
        const opt = {
          margin: 10,
          filename: `SkillSum_${title.replace(/\s+/g, '_')}_${startDate}.pdf`,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: { scale: 2 },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' }
        };
        html2pdf().from(container).set(opt).save().then(() => {
          document.body.removeChild(container);
        }).catch(err => {
          console.error(err);
          document.body.removeChild(container);
          window.print();
        });
      } else {
        window.print();
        document.body.removeChild(container);
      }
    }
  };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = SkillSumReports;
}
