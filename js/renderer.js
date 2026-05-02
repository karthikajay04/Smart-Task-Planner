// Elements
const modal = document.getElementById('task-modal');
const addTaskBtn = document.getElementById('add-task-btn');
const closeModal = document.getElementById('close-modal');
const taskForm = document.getElementById('task-form');
const navBtns = document.querySelectorAll('.nav-btn');
const viewSections = document.querySelectorAll('.view-section');

// Date Display
const dateDisplay = document.getElementById('current-date');
const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
dateDisplay.textContent = new Date().toLocaleDateString('en-US', options);

let tasks = [];
let dailyTasks = [];
let notificationInterval;

// Initialize
async function init() {
    tasks = await window.api.readTasks();
    dailyTasks = await window.api.readDailyTasks();

    checkRollover();

    renderTasks();
    renderDailyTasks();
    renderMonthlyReports();
    renderCalendar();
    renderAnalytics();
    setupEventListeners();
    setupNotifications();
}

function setupEventListeners() {
    // Modal
    addTaskBtn.addEventListener('click', () => {
        document.getElementById('task-date').valueAsDate = new Date();
        modal.classList.add('active');
    });

    closeModal.addEventListener('click', () => {
        modal.classList.remove('active');
        taskForm.reset();
    });

    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('active');
            taskForm.reset();
        }
    });

    // Global Quick Add
    if (window.api && window.api.onQuickAdd) {
        window.api.onQuickAdd(() => {
            document.getElementById('task-date').valueAsDate = new Date();
            modal.classList.add('active');
            setTimeout(() => document.getElementById('task-title').focus(), 100);
        });
    }

    // Form Submit
    taskForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const title = document.getElementById('task-title').value;
        const desc = document.getElementById('task-desc').value;
        const dateStr = document.getElementById('task-date').value;
        const time = document.getElementById('task-time').value;
        const repeat = document.getElementById('task-repeat').value || 'none';

        let datesToCreate = [];
        // Append T00:00:00 so the Date constructor parses it in the local timezone, not UTC
        const baseDate = new Date(dateStr + 'T00:00:00');

        if (repeat === 'none') {
            datesToCreate.push(new Date(baseDate));
        } else if (repeat === 'every_day_week') {
            for (let i = 0; i < 7; i++) {
                const d = new Date(baseDate);
                d.setDate(d.getDate() + i);
                datesToCreate.push(d);
            }
        } else if (repeat === 'every_day_month') {
            for (let i = 0; i < 30; i++) {
                const d = new Date(baseDate);
                d.setDate(d.getDate() + i);
                datesToCreate.push(d);
            }
        } else if (repeat === 'this_week') {
            // 0 is Sunday, 1 is Monday. Let's create until Sunday.
            let dayOfWeek = baseDate.getDay();
            let daysToSunday = dayOfWeek === 0 ? 0 : 7 - dayOfWeek;
            for (let i = 0; i <= daysToSunday; i++) {
                const d = new Date(baseDate);
                d.setDate(d.getDate() + i);
                datesToCreate.push(d);
            }
        }

        datesToCreate.forEach((d, index) => {
            const year = d.getFullYear();
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            const formattedDate = `${year}-${month}-${day}`;

            const newTask = {
                id: Date.now().toString() + '-' + index,
                title,
                description: desc,
                deadlineDate: formattedDate,
                deadlineTime: time,
                completed: false,
                createdAt: new Date().toISOString(),
                notified: false
            };
            tasks.push(newTask);
        });
        await saveAndRender();

        modal.classList.remove('active');
        taskForm.reset();
    });

    // Navigation
    navBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            navBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const tabId = btn.getAttribute('data-tab');
            viewSections.forEach(section => {
                section.classList.remove('active');
            });
            document.getElementById(tabId).classList.add('active');
        });
    });

    // Daily Tasks
    const addDailyBtn = document.getElementById('add-daily-btn');
    const newDailyTitle = document.getElementById('new-daily-title');
    if (addDailyBtn && newDailyTitle) {
        addDailyBtn.addEventListener('click', async () => {
            const title = newDailyTitle.value.trim();
            if (!title) return;

            dailyTasks.push({
                id: Date.now().toString(),
                title,
                records: {}
            });
            newDailyTitle.value = '';
            await window.api.saveDailyTasks(dailyTasks);
            renderDailyTasks();
        });
    }
}

function getLocalTodayDateString() {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

async function toggleDailyTaskBox(id, dateKey) {
    const task = dailyTasks.find(t => t.id === id);
    if (task) {
        if (!task.records) task.records = {};

        if (task.records[dateKey] === 'done') {
            delete task.records[dateKey];
        } else {
            task.records[dateKey] = 'done';
        }
        await window.api.saveDailyTasks(dailyTasks);
        renderDailyTasks();
        renderMonthlyReports();
    }
}

function renderDailyTasks() {
    const tbody = document.getElementById('list-daily');
    if (!tbody) return;

    tbody.innerHTML = '';

    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth(); // 0-11

    // Get number of days in the current month
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

    const monthDisplay = document.getElementById('current-month-display');
    const daysCount = document.getElementById('days-count');
    if (monthDisplay) monthDisplay.textContent = today.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    if (daysCount) daysCount.textContent = daysInMonth;

    if (dailyTasks.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" style="text-align: center; padding: 20px; color: var(--text-muted);">No daily tasks added yet.</td></tr>';
        return;
    }

    dailyTasks.forEach(task => {
        const tr = document.createElement('tr');

        let boxesHTML = '<div class="tracker-boxes" style="display: flex; gap: 4px; flex-wrap: wrap;">';

        let completedMonth = 0;

        for (let i = 1; i <= daysInMonth; i++) {
            const dayStr = String(i).padStart(2, '0');
            const monthStr = String(currentMonth + 1).padStart(2, '0');
            const dateKey = `${currentYear}-${monthStr}-${dayStr}`;

            const isDone = task.records && task.records[dateKey] === 'done';
            if (isDone) completedMonth++;

            const isToday = i === today.getDate();

            let boxClass = 'tracker-box';
            if (isDone) boxClass += ' done';
            if (isToday) boxClass += ' today';

            boxesHTML += `
            <div class="tracker-day" style="display: flex; flex-direction: column; align-items: center; gap: 2px;">
                <span style="font-size: 0.65rem; color: var(--text-muted);">${i}</span>
                <div class="${boxClass}" data-id="${task.id}" data-date="${dateKey}" title="${dateKey}"></div>
            </div>`;
        }

        boxesHTML += '</div>';

        // Calculate Stats
        let totalCompleted = 0;
        let overallMaxStreak = 0;
        let currentStreak = 0;

        if (task.records) {
            const sortedDates = Object.keys(task.records).filter(k => task.records[k] === 'done').sort();
            totalCompleted = sortedDates.length;

            if (sortedDates.length > 0) {
                let streak = 1;
                let maxStreak = 1;
                for (let i = 1; i < sortedDates.length; i++) {
                    const diffDays = getDiffDays(sortedDates[i - 1], sortedDates[i]);
                    if (diffDays === 1) {
                        streak++;
                        if (streak > maxStreak) maxStreak = streak;
                    } else {
                        streak = 1;
                    }
                }
                overallMaxStreak = maxStreak;

                // Calculate current streak
                const todayStr = getLocalTodayDateString();
                const yesterdayDateObj = new Date();
                yesterdayDateObj.setDate(yesterdayDateObj.getDate() - 1);
                const yy = yesterdayDateObj.getFullYear();
                const ym = String(yesterdayDateObj.getMonth() + 1).padStart(2, '0');
                const yd = String(yesterdayDateObj.getDate()).padStart(2, '0');
                const yesterdayStr = `${yy}-${ym}-${yd}`;

                let lastDateInStreak = null;
                if (task.records[todayStr] === 'done') {
                    lastDateInStreak = todayStr;
                } else if (task.records[yesterdayStr] === 'done') {
                    lastDateInStreak = yesterdayStr;
                }

                if (lastDateInStreak) {
                    currentStreak = 1;
                    const [ly, lm, ld] = lastDateInStreak.split('-').map(Number);
                    let checkDate = new Date(ly, lm - 1, ld);

                    while (true) {
                        checkDate.setDate(checkDate.getDate() - 1);
                        const cy = checkDate.getFullYear();
                        const cm = String(checkDate.getMonth() + 1).padStart(2, '0');
                        const cd = String(checkDate.getDate()).padStart(2, '0');
                        const cKey = `${cy}-${cm}-${cd}`;
                        if (task.records[cKey] === 'done') {
                            currentStreak++;
                        } else {
                            break;
                        }
                    }
                }
            }
        }

        const progressPercent = Math.round((completedMonth / daysInMonth) * 100);

        tr.innerHTML = `
            <td style="font-weight: 500; vertical-align: top;">
                <div style="font-size: 1.05rem; margin-bottom: 8px;">${escapeHTML(task.title)}</div>
                <div style="font-size: 0.8rem; color: var(--text-muted); line-height: 1.5; background: var(--bg-color); padding: 8px; border-radius: 6px; border: 1px solid var(--border-color); display: inline-block;">
                    ⚡ Current Streak: <strong style="color: var(--text-main);">${currentStreak}</strong><br>
                    🔥 Max Streak: <strong style="color: var(--text-main);">${overallMaxStreak}</strong><br>
                    ✅ Total Done: <strong style="color: var(--text-main);">${totalCompleted}</strong><br>
                    📊 Month Progress: <strong style="color: var(--text-main);">${progressPercent}%</strong>
                </div>
            </td>
            <td style="vertical-align: top; padding-top: 20px;">
                ${boxesHTML}
            </td>
            <td style="text-align: center; vertical-align: top; padding-top: 20px;">
                <button class="delete-btn delete-daily" data-id="${task.id}" title="Delete Task">🗑️</button>
            </td>
        `;
        tbody.appendChild(tr);
    });

    tbody.querySelectorAll('.tracker-box').forEach(box => {
        box.addEventListener('click', async (e) => {
            const id = e.currentTarget.getAttribute('data-id');
            const dateKey = e.currentTarget.getAttribute('data-date');
            await toggleDailyTaskBox(id, dateKey);
        });
    });

    tbody.querySelectorAll('.delete-daily').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const id = e.currentTarget.getAttribute('data-id');
            if (confirm('Are you sure you want to delete this daily task?')) {
                dailyTasks = dailyTasks.filter(t => t.id !== id);
                await window.api.saveDailyTasks(dailyTasks);
                renderDailyTasks();
            }
        });
    });
}

function renderTasks() {
    // Clear current lists
    document.getElementById('list-today').innerHTML = '';
    document.getElementById('list-tomorrow').innerHTML = '';
    document.getElementById('list-upcoming').innerHTML = '';
    document.getElementById('list-completed').innerHTML = '';

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Sort tasks by date and time
    const sortedTasks = [...tasks].sort((a, b) => {
        const dateA = new Date(`${a.deadlineDate}T${a.deadlineTime || '23:59'}`);
        const dateB = new Date(`${b.deadlineDate}T${b.deadlineTime || '23:59'}`);
        return dateA - dateB;
    });

    let todayCount = 0, tomorrowCount = 0, upcomingCount = 0, completedCount = 0;

    sortedTasks.forEach(task => {
        const taskEl = createTaskElement(task);

        if (task.completed) {
            document.getElementById('list-completed').appendChild(taskEl);
            completedCount++;
            return;
        }

        const taskDate = new Date(task.deadlineDate);
        taskDate.setHours(0, 0, 0, 0);

        // Check if overdue
        const now = new Date();
        const taskDateTime = new Date(`${task.deadlineDate}T${task.deadlineTime || '23:59'}`);
        if (now > taskDateTime && !task.completed) {
            taskEl.classList.add('overdue');
        }

        if (taskDate.getTime() === today.getTime() || taskDate < today) {
            document.getElementById('list-today').appendChild(taskEl);
            todayCount++;
        } else if (taskDate.getTime() === tomorrow.getTime()) {
            document.getElementById('list-tomorrow').appendChild(taskEl);
            tomorrowCount++;
        } else {
            document.getElementById('list-upcoming').appendChild(taskEl);
            upcomingCount++;
        }
    });

    // Handle empty states
    if (todayCount === 0) document.getElementById('list-today').innerHTML = '<p class="empty-message">No tasks for today. Awesome!</p>';
    if (tomorrowCount === 0) document.getElementById('list-tomorrow').innerHTML = '<p class="empty-message">No tasks for tomorrow.</p>';
    if (upcomingCount === 0) document.getElementById('list-upcoming').innerHTML = '<p class="empty-message">No upcoming tasks.</p>';
    if (completedCount === 0) document.getElementById('list-completed').innerHTML = '<p class="empty-message">No completed tasks yet.</p>';
}

function createTaskElement(task) {
    const div = document.createElement('div');
    div.className = `task-card ${task.completed ? 'completed' : ''}`;

    div.innerHTML = `
        <div class="task-checkbox-container">
            <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''}>
        </div>
        <div class="task-details">
            <h3 class="task-title">${escapeHTML(task.title)}</h3>
            ${task.description ? `<p class="task-desc">${escapeHTML(task.description)}</p>` : ''}
            <div class="task-meta">
                <span class="task-deadline">
                    📅 ${formatDateStr(task.deadlineDate)} ${task.deadlineTime ? `⏰ ${task.deadlineTime}` : ''}
                </span>
            </div>
        </div>
        <button class="delete-btn" title="Delete Task">🗑️</button>
    `;

    const checkbox = div.querySelector('.task-checkbox');
    checkbox.addEventListener('change', () => toggleTask(task.id));

    const deleteBtn = div.querySelector('.delete-btn');
    deleteBtn.addEventListener('click', () => deleteTask(task.id));

    return div;
}

async function toggleTask(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.completed = !task.completed;
        await saveAndRender();
    }
}

async function deleteTask(id) {
    if (confirm('Are you sure you want to delete this task?')) {
        tasks = tasks.filter(t => t.id !== id);
        await saveAndRender();
    }
}

let currentCalendarDateStr = null;

async function saveAndRender() {
    await window.api.saveTasks(tasks);
    renderTasks();
    renderCalendar();
    renderAnalytics();
    if (currentCalendarDateStr) {
        showCalendarDayTasks(currentCalendarDateStr);
    }
}

function setupNotifications() {
    // Check every minute
    notificationInterval = setInterval(() => {
        const now = new Date();
        let updated = false;

        tasks.forEach(task => {
            if (!task.completed && task.deadlineTime && !task.notified) {
                const taskTime = new Date(`${task.deadlineDate}T${task.deadlineTime}`);

                // If the current time is exactly the task time or up to 1 minute past
                const diffMin = (now - taskTime) / 1000 / 60;
                if (diffMin >= 0 && diffMin < 1) {
                    window.api.showNotification({
                        title: 'Task Reminder',
                        body: `"${task.title}" is due now!`
                    });
                    task.notified = true;
                    updated = true;
                }
            }
        });

        if (updated) {
            window.api.saveTasks(tasks);
        }
    }, 60000);
}

function formatDateStr(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function escapeHTML(str) {
    const div = document.createElement('div');
    div.innerText = str;
    return div.innerHTML;
}

function getDiffDays(dateStr1, dateStr2) {
    const [y1, m1, d1] = dateStr1.split('-').map(Number);
    const [y2, m2, d2] = dateStr2.split('-').map(Number);
    const date1 = new Date(y1, m1 - 1, d1);
    const date2 = new Date(y2, m2 - 1, d2);
    const diffTime = Math.abs(date2 - date1);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

function renderMonthlyReports() {
    const reportsList = document.getElementById('list-monthly-reports');
    if (!reportsList) return;
    reportsList.innerHTML = '';

    const today = new Date();
    const currentYearMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

    const monthlyData = {};

    dailyTasks.forEach(task => {
        if (!task.records) return;

        const datesByMonth = {};
        Object.keys(task.records).forEach(dateStr => {
            if (task.records[dateStr] === 'done') {
                const yyyymm = dateStr.substring(0, 7);
                if (!datesByMonth[yyyymm]) datesByMonth[yyyymm] = [];
                datesByMonth[yyyymm].push(dateStr);
            }
        });

        for (const [yyyymm, dates] of Object.entries(datesByMonth)) {
            if (yyyymm === currentYearMonth) continue;

            if (!monthlyData[yyyymm]) monthlyData[yyyymm] = [];

            dates.sort();
            let monthMaxStreak = 0;
            if (dates.length > 0) {
                let streak = 1;
                let maxStreak = 1;
                for (let i = 1; i < dates.length; i++) {
                    const diffDays = getDiffDays(dates[i - 1], dates[i]);
                    if (diffDays === 1) {
                        streak++;
                        if (streak > maxStreak) maxStreak = streak;
                    } else {
                        streak = 1;
                    }
                }
                monthMaxStreak = maxStreak;
            }

            const [y, m] = yyyymm.split('-');
            const daysInMonth = new Date(y, m, 0).getDate();

            monthlyData[yyyymm].push({
                title: task.title,
                completed: dates.length,
                maxStreak: monthMaxStreak,
                daysInMonth: daysInMonth
            });
        }
    });

    const sortedMonths = Object.keys(monthlyData).sort().reverse();

    if (sortedMonths.length === 0) {
        reportsList.innerHTML = '<p class="empty-message">No monthly reports available yet.</p>';
        return;
    }

    sortedMonths.forEach(yyyymm => {
        const [y, m] = yyyymm.split('-');
        const monthName = new Date(y, m - 1).toLocaleString('default', { month: 'long', year: 'numeric' });

        const card = document.createElement('div');
        card.className = 'task-card';
        card.style.flexDirection = 'column';
        card.style.alignItems = 'stretch';

        let habitsHTML = `<h3 style="margin-bottom: 10px; color: var(--primary-color); border-bottom: 1px solid var(--border-color); padding-bottom: 5px;">${monthName} Summary</h3>`;
        habitsHTML += `<ul style="list-style: none; padding: 0; margin: 0;">`;

        monthlyData[yyyymm].forEach(stat => {
            const pct = Math.round((stat.completed / stat.daysInMonth) * 100);
            habitsHTML += `
                <li style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px dashed var(--border-color);">
                    <span style="font-weight: 500;">${escapeHTML(stat.title)}</span>
                    <span style="color: var(--text-muted); font-size: 0.9rem;">
                        ${stat.completed}/${stat.daysInMonth} (${pct}%) • 🔥 Max Streak: ${stat.maxStreak}
                    </span>
                </li>
            `;
        });

        habitsHTML += `</ul>`;
        card.innerHTML = habitsHTML;
        reportsList.appendChild(card);
    });
}

// Start
init();

// Feature 3: Morning Review / Rollover
function checkRollover() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const overdueTasks = tasks.filter(t => {
        if (t.completed) return false;
        const taskDate = new Date(t.deadlineDate);
        taskDate.setHours(0, 0, 0, 0);
        return taskDate < today;
    });

    if (overdueTasks.length > 0) {
        const rolloverModal = document.getElementById('rollover-modal');
        if (rolloverModal) {
            document.getElementById('overdue-count').textContent = overdueTasks.length;
            rolloverModal.classList.add('active');

            document.getElementById('rollover-move-btn').onclick = async () => {
                const todayStr = getLocalTodayDateString();
                tasks.forEach(t => {
                    if (!t.completed) {
                        const taskDate = new Date(t.deadlineDate);
                        taskDate.setHours(0, 0, 0, 0);
                        if (taskDate < today) {
                            t.deadlineDate = todayStr;
                        }
                    }
                });
                await saveAndRender();
                rolloverModal.classList.remove('active');
            };

            document.getElementById('rollover-delete-btn').onclick = async () => {
                const idsToDelete = overdueTasks.map(t => t.id);
                tasks = tasks.filter(t => !idsToDelete.includes(t.id));
                await saveAndRender();
                rolloverModal.classList.remove('active');
            };

            document.getElementById('rollover-ignore-btn').onclick = () => {
                rolloverModal.classList.remove('active');
            };
        }
    }
}

// Feature 4: Calendar View
function renderCalendar() {
    const grid = document.getElementById('calendar-grid');
    if (!grid) return;
    grid.innerHTML = '';

    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth();

    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const firstDay = new Date(currentYear, currentMonth, 1).getDay(); // 0 is Sunday

    const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    daysOfWeek.forEach(day => {
        const header = document.createElement('div');
        header.style.fontWeight = 'bold';
        header.style.textAlign = 'center';
        header.style.padding = '10px 0';
        header.style.borderBottom = '2px solid var(--border-color)';
        header.textContent = day;
        grid.appendChild(header);
    });

    for (let i = 0; i < firstDay; i++) {
        const emptyCell = document.createElement('div');
        grid.appendChild(emptyCell);
    }

    for (let i = 1; i <= daysInMonth; i++) {
        const cell = document.createElement('div');
        cell.style.padding = '15px';
        cell.style.border = '1px solid var(--border-color)';
        cell.style.borderRadius = '4px';
        cell.style.minHeight = '80px';
        cell.style.position = 'relative';

        const dateNum = document.createElement('span');
        dateNum.style.fontWeight = 'bold';
        dateNum.textContent = i;
        cell.appendChild(dateNum);

        const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
        const tasksForDay = tasks.filter(t => t.deadlineDate === dateStr && !t.completed);

        if (tasksForDay.length > 0) {
            const indicator = document.createElement('div');
            indicator.style.marginTop = '10px';
            indicator.style.fontSize = '0.8rem';
            indicator.style.color = 'white';
            indicator.style.background = 'var(--primary-color)';
            indicator.style.padding = '2px 5px';
            indicator.style.borderRadius = '4px';
            indicator.textContent = `${tasksForDay.length} task${tasksForDay.length > 1 ? 's' : ''}`;
            cell.appendChild(indicator);
        }

        if (i === today.getDate()) {
            cell.style.background = 'var(--bg-color)';
            cell.style.borderColor = 'var(--primary-color)';
        }

        cell.style.cursor = 'pointer';
        cell.addEventListener('click', () => {
            showCalendarDayTasks(dateStr);
        });

        grid.appendChild(cell);
    }
}

function showCalendarDayTasks(dateStr) {
    currentCalendarDateStr = dateStr;
    const panel = document.getElementById('calendar-day-panel');
    const title = document.getElementById('calendar-day-title');
    const tasksContainer = document.getElementById('calendar-day-tasks');

    if (!panel || !title || !tasksContainer) return;

    panel.style.display = 'block';

    const displayDate = new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    title.textContent = `Tasks for ${displayDate}`;

    tasksContainer.innerHTML = '';

    const tasksForDay = tasks.filter(t => t.deadlineDate === dateStr);

    if (tasksForDay.length === 0) {
        tasksContainer.innerHTML = '<p class="empty-message">No tasks scheduled for this date.</p>';
        return;
    }

    // Sort so uncompleted are first
    const sorted = [...tasksForDay].sort((a, b) => {
        if (a.completed === b.completed) return 0;
        return a.completed ? 1 : -1;
    });

    sorted.forEach(task => {
        const taskEl = createTaskElement(task);
        tasksContainer.appendChild(taskEl);
    });
}

// Feature 5: Analytics
let tasksChartInstance = null;
function renderAnalytics() {
    const canvas = document.getElementById('tasksChart');
    if (!canvas) return;

    const completed = tasks.filter(t => t.completed).length;
    const pending = tasks.filter(t => !t.completed).length;

    const data = {
        labels: ['Completed Tasks', 'Pending Tasks'],
        datasets: [{
            data: [completed, pending],
            backgroundColor: ['#10b981', '#4f46e5'],
            hoverBackgroundColor: ['#059669', '#4338ca']
        }]
    };

    if (tasksChartInstance) {
        tasksChartInstance.destroy();
    }

    const ctx = canvas.getContext('2d');
    if (window.Chart) {
        tasksChartInstance = new Chart(ctx, {
            type: 'doughnut',
            data: data,
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'bottom',
                    },
                    title: {
                        display: true,
                        text: 'Task Completion Overview'
                    }
                }
            }
        });
    }
}
