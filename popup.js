// 币种符号映射
const currencySymbols = {
  CNY: '¥',
  USD: '$',
  EUR: '€',
  GBP: '£',
  JPY: '¥',
  HKD: 'HK$',
  KRW: '₩'
};

// 全局变量
let timerInterval = null;
let isRunning = false;

// DOM 元素
const salaryInput = document.getElementById('salary');
const currencySelect = document.getElementById('currency');
const workHoursInput = document.getElementById('workHours');
const workDaysInput = document.getElementById('workDays');
const payDateInput = document.getElementById('payDate');
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const resetBtn = document.getElementById('resetBtn');
const elapsedTimeDisplay = document.getElementById('elapsedTime');
const earningsDisplay = document.getElementById('earnings');
const currencyDisplay = document.getElementById('currencyDisplay');
const hourlyRateDisplay = document.getElementById('hourlyRate');
const secondRateDisplay = document.getElementById('secondRate');
const daysUntilPayDisplay = document.getElementById('daysUntilPay');
const lastPayDateDisplay = document.getElementById('lastPayDate');
const salaryStartDateDisplay = document.getElementById('salaryStartDate');

// 从本地存储加载数据
function loadSavedData() {
  const saved = localStorage.getItem('salaryTimerData');
  if (saved) {
    const data = JSON.parse(saved);
    salaryInput.value = data.salary || '';
    currencySelect.value = data.currency || 'CNY';
    workHoursInput.value = data.workHours || 8;
    workDaysInput.value = data.workDays || 22;
    payDateInput.value = data.payDate || 5;
    
    // 恢复运行状态
    if (data.isRunning) {
      isRunning = true;
      startTimer();
      updateButtonStates();
    } else {
      // 显示从上次发薪日开始的累计时间
      updateDisplayFromLastPay();
    }
  } else {
    // 首次使用，从上次发薪日开始显示
    updateDisplayFromLastPay();
  }
}

// 保存数据到本地存储
function saveData() {
  const data = {
    salary: salaryInput.value,
    currency: currencySelect.value,
    workHours: workHoursInput.value,
    workDays: workDaysInput.value,
    payDate: payDateInput.value,
    isRunning: isRunning
  };
  localStorage.setItem('salaryTimerData', JSON.stringify(data));
}

// 计算时薪
function calculateHourlyRate() {
  const salary = parseFloat(salaryInput.value) || 0;
  const workHours = parseFloat(workHoursInput.value) || 8;
  const workDays = parseFloat(workDaysInput.value) || 22;
  
  if (salary <= 0 || workHours <= 0 || workDays <= 0) {
    return 0;
  }
  
  // 月薪 / (每日工作时长 * 每月工作天数)
  return salary / (workHours * workDays);
}

// 计算秒薪
function calculateSecondRate() {
  return calculateHourlyRate() / 3600;
}

// 计算已赚金额
function calculateEarnings(elapsedMs) {
  const secondRate = calculateSecondRate();
  const elapsedSeconds = elapsedMs / 1000;
  return secondRate * elapsedSeconds;
}

// 格式化时间显示（毫秒精度）
function formatTime(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const milliseconds = ms % 1000;
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(milliseconds).padStart(3, '0')}`;
}

// 格式化金额显示
function formatCurrency(amount) {
  return amount.toFixed(2);
}

// 更新显示
function updateDisplay(elapsedMs) {
  elapsedTimeDisplay.textContent = formatTime(elapsedMs);
  
  const earnings = calculateEarnings(elapsedMs);
  earningsDisplay.textContent = formatCurrency(earnings);
  
  const currency = currencySelect.value;
  currencyDisplay.textContent = currencySymbols[currency] || currency;
  
  const hourlyRate = calculateHourlyRate();
  hourlyRateDisplay.textContent = formatCurrency(hourlyRate);
  
  const secondRate = calculateSecondRate();
  secondRateDisplay.textContent = formatCurrency(secondRate);
  
  // 更新距离发薪天数和上次发薪日期
  updateDaysUntilPay();
}

// 从上次发薪日开始更新显示
function updateDisplayFromLastPay() {
  const elapsedMs = getElapsedSinceLastPay();
  updateDisplay(elapsedMs);
}

// 获取每月发薪日期（1-31）
function getPayDayOfMonth() {
  return parseInt(payDateInput.value) || 5;
}

// 计算上次发薪日期
function getLastPayDate() {
  const payDay = getPayDayOfMonth();
  const today = new Date();
  const currentDay = today.getDate();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();
  
  let lastPayDate = new Date(currentYear, currentMonth, payDay);
  lastPayDate.setHours(0, 0, 0, 0);
  
  // 如果今天已经过了本月的发薪日，上次发薪日就是本月的发薪日
  // 如果今天还没到本月的发薪日，上次发薪日就是上个月的发薪日
  if (currentDay < payDay) {
    // 还没到本月发薪日，上次发薪日是上个月
    lastPayDate = new Date(currentYear, currentMonth - 1, payDay);
    lastPayDate.setHours(0, 0, 0, 0);
  }
  
  return lastPayDate;
}

// 计算计薪开始日期（上次发薪日的次日0点）
function getSalaryStartDate() {
  const lastPayDate = getLastPayDate();
  // 从上次发薪日的第二天0点开始计算
  const startDate = new Date(lastPayDate);
  startDate.setDate(startDate.getDate() + 1);
  startDate.setHours(0, 0, 0, 0);
  return startDate;
}

// 计算下次发薪日期
function getNextPayDate() {
  const payDay = getPayDayOfMonth();
  const today = new Date();
  const currentDay = today.getDate();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();
  
  let nextPayDate = new Date(currentYear, currentMonth, payDay);
  nextPayDate.setHours(0, 0, 0, 0);
  
  // 如果今天已经过了本月的发薪日，下次发薪日是下个月
  // 如果今天还没到本月的发薪日，下次发薪日就是本月的发薪日
  if (currentDay >= payDay) {
    // 已经过了本月发薪日，下次发薪日是下个月
    nextPayDate = new Date(currentYear, currentMonth + 1, payDay);
    nextPayDate.setHours(0, 0, 0, 0);
  }
  
  return nextPayDate;
}

// 更新距离发薪天数
function updateDaysUntilPay() {
  const nextPayDate = getNextPayDate();
  const lastPayDate = getLastPayDate();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const diffTime = nextPayDate - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays < 0) {
    daysUntilPayDisplay.textContent = '已过期';
    daysUntilPayDisplay.style.color = '#dc3545';
  } else if (diffDays === 0) {
    daysUntilPayDisplay.textContent = '今天';
    daysUntilPayDisplay.style.color = '#28a745';
  } else {
    daysUntilPayDisplay.textContent = `${diffDays} 天`;
    daysUntilPayDisplay.style.color = '#856404';
  }
  
  // 显示上次发薪日期
  const year = lastPayDate.getFullYear();
  const month = String(lastPayDate.getMonth() + 1).padStart(2, '0');
  const day = String(lastPayDate.getDate()).padStart(2, '0');
  lastPayDateDisplay.textContent = `${year}-${month}-${day}`;
  
  // 显示计薪开始日期（上次发薪日的次日）
  const salaryStartDate = getSalaryStartDate();
  const startYear = salaryStartDate.getFullYear();
  const startMonth = String(salaryStartDate.getMonth() + 1).padStart(2, '0');
  const startDay = String(salaryStartDate.getDate()).padStart(2, '0');
  salaryStartDateDisplay.textContent = `${startYear}-${startMonth}-${startDay}`;
}

// 从上次发薪日的次日开始计算累计时间（毫秒）
function getElapsedSinceLastPay() {
  const salaryStartDate = getSalaryStartDate();
  const now = new Date();
  
  // 计算从上次发薪日的次日0点到现在的时间差
  const elapsedMs = now - salaryStartDate;
  
  // 确保不为负数（如果还没到发薪日的次日，返回0）
  return Math.max(0, elapsedMs);
}

// 开始计时（实时更新从上次发薪日开始的累计时间）
function startTimer() {
  if (isRunning) return;
  
  isRunning = true;
  
  timerInterval = setInterval(() => {
    // 实时计算从上次发薪日到现在的累计时间
    updateDisplayFromLastPay();
    saveData();
  }, 10); // 每10毫秒更新一次，确保毫秒精度
  
  updateButtonStates();
}

// 停止计时
function stopTimer() {
  if (!isRunning) return;
  
  isRunning = false;
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  
  // 显示从上次发薪日开始的累计时间
  updateDisplayFromLastPay();
  updateButtonStates();
  saveData();
}

// 重置（重置到上次发薪日，但实际显示仍然是从上次发薪日开始的累计时间）
function resetTimer() {
  stopTimer();
  // 重置后仍然显示从上次发薪日开始的累计时间
  updateDisplayFromLastPay();
  saveData();
}

// 更新按钮状态
function updateButtonStates() {
  if (isRunning) {
    startBtn.style.display = 'none';
    stopBtn.style.display = 'block';
    resetBtn.style.display = 'none'; // 运行时不需要重置按钮
  } else {
    startBtn.style.display = 'block';
    stopBtn.style.display = 'none';
    resetBtn.style.display = 'none'; // 简化界面，不需要重置按钮
  }
}

// 事件监听器
startBtn.addEventListener('click', () => {
  if (!salaryInput.value || parseFloat(salaryInput.value) <= 0) {
    alert('请输入有效的薪资水平');
    return;
  }
  startTimer();
});

stopBtn.addEventListener('click', stopTimer);
resetBtn.addEventListener('click', resetTimer);

// 输入变化时更新显示和保存数据
salaryInput.addEventListener('input', () => {
  updateDisplayFromLastPay();
  saveData();
});

currencySelect.addEventListener('change', () => {
  updateDisplayFromLastPay();
  saveData();
});

workHoursInput.addEventListener('input', () => {
  updateDisplayFromLastPay();
  saveData();
});

workDaysInput.addEventListener('input', () => {
  updateDisplayFromLastPay();
  saveData();
});

payDateInput.addEventListener('change', () => {
  // 发薪日期变化时，重新计算从新的上次发薪日开始的累计时间
  updateDaysUntilPay();
  updateDisplayFromLastPay();
  saveData();
});

// 初始化
loadSavedData();
updateButtonStates();

// 页面可见性变化时处理（页面重新可见时刷新显示）
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && isRunning) {
    // 页面重新可见时，刷新显示（基于实时计算，不需要特殊处理）
    updateDisplayFromLastPay();
  }
});

