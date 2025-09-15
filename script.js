// Sensor Data Table
const tableBody = document.getElementById('sensor-data');
const areas = ['quan1','quan2','quan3','quan4','quan5','quan6'];
firebase.database().ref('/').on('value', snapshot => {
  tableBody.innerHTML = '';
  areas.forEach(area => {
    const childSnap = snapshot.child(area);
    if (!childSnap.exists()) return;
    const data = childSnap.val();
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${area}</td>
      <td>${data.Nhietdo ?? '—'}°C</td>
      <td>${data.DoAm   ?? '—'}%</td>
    `;
    tableBody.appendChild(tr);
  });
});

// Chart instance variable
let chartInstance = null;

// Initialization after DOM loaded
document.addEventListener('DOMContentLoaded', () => {
  // Current weather elements
  const descEl = document.getElementById('weather-desc');
  const windEl = document.getElementById('wind-speed');
  const tempEl = document.getElementById('temp-value');
  const humidityEl = document.getElementById('humidity-value');

  // Fetch and display current weather
  const API_KEY = 'a5258958af48c1957c097be476b07ce1';
  const CITY_ID = '1566083';
  const URL = `https://api.openweathermap.org/data/2.5/weather?id=${CITY_ID}&appid=${API_KEY}&units=metric&lang=en`;
  async function fetchWeather() {
    try {
      const res = await fetch(URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      descEl.textContent = data.weather[0].description.replace(/^./, s => s.toUpperCase());
      windEl.innerHTML = `<img src="images/wind-solid.svg" width="20" height="20"> ${data.wind.speed} m/s`;
      tempEl.innerHTML = `<img src="images/temperature.png" width="20" height="20"> ${data.main.temp}°C`;
      humidityEl.innerHTML = `<img src="images/humidity.png" width="20" height="20"> ${data.main.humidity}%`;
    } catch(err) {
      console.error('Error fetching current weather:', err);
      descEl.textContent = 'Không lấy được dữ liệu';
    }
  }
  fetchWeather();
  setInterval(fetchWeather, 10 * 60 * 1000);

  // CSV Chart for next 7 days
  const csvPath = './Ho Chi Minh next7days.csv';
  fetch(csvPath)
    .then(res => { if (!res.ok) throw new Error(`HTTP ${res.status}`); return res.text(); })
    .then(text => {
      const rows = text.trim().split(/\r?\n/).map(r => r.split(','));
      const headers = rows[0].map(h => h.trim());
      console.log('CSV headers:', headers);
      const dateIdx = headers.findIndex(h => /date|datetime/i.test(h));
      const humIdx  = headers.findIndex(h => /hum/i.test(h));
      const tempIdx = headers.findIndex(h => /^temp$/i.test(h) || (/temp/i.test(h) && !/max|min/i.test(h)));
      if (dateIdx < 0 || humIdx < 0 || tempIdx < 0) {
        console.error('CSV header mismatch:', headers);
        return;
      }
      const dataRows = rows.slice(1);
      const labels = dataRows.map(r => r[dateIdx]);
      const humidity = dataRows.map(r => parseFloat(r[humIdx]));
      const temperature = dataRows.map(r => parseFloat(r[tempIdx]));

      const ctx = document.getElementById('weatherChart').getContext('2d');
      if (chartInstance && typeof chartInstance.destroy === 'function') {
        chartInstance.destroy();
      }
      chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
          labels,
          datasets: [
            { label: 'Humidity', data: humidity, fill: false, yAxisID: 'y' },
            { label: 'Temperature', data: temperature, fill: false, yAxisID: 'y1' }
          ]
        },
        options: {
          responsive: true,
          interaction: { mode: 'index', intersect: false },
          scales: {
            y: { type: 'linear', position: 'left' },
            y1: { type: 'linear', position: 'right', grid: { drawOnChartArea: false } }
          }
        }
      });
    })
    .catch(err => console.error('Error loading CSV chart:', err));

// ==== New: Device Usage Chart ====
fetch('./devices_usage.csv')
  .then(res => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.text();
  })
  .then(text => {
    const rows = text.trim().split(/\r?\n/).map(r => r.split(','));
    const headers = rows[0];
    const dataRows = rows.slice(1);

    // Lấy labels (thứ trong tuần) và 3 cột giờ
    const labels = dataRows.map(r => r[0]);
    const curtain = dataRows.map(r => parseFloat(r[1]));
    const light   = dataRows.map(r => parseFloat(r[2]));
    const Airconditioner      = dataRows.map(r => parseFloat(r[3]));

    const ctx2 = document.getElementById('usageChart').getContext('2d');
    new Chart(ctx2, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          { label: 'Curtain (h)', data: curtain,   yAxisID: 'y' },
          { label: 'Light   (h)', data: light,     yAxisID: 'y' },
          { label: 'Ariconditioner      (h)', data: Airconditioner,        yAxisID: 'y' }
        ]
      },
      options: {
        responsive: true,
        scales: {
          y: {
            beginAtZero: true,
            title: { display: true, text: 'Hours used' }
          }
        }
      }
    });
  })
  .catch(err => console.error('Error loading devices_usage.csv:', err));

  // ==== Pie Chart: Time Allocation ====
fetch('./daily_time_spent.csv')
  .then(res => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.text();
  })
  .then(text => {
    const rows = text.trim().split(/\r?\n/).map(r => r.split(','));
    const labels = [];
    const values = [];

    rows.slice(1).forEach(row => {
      labels.push(row[0]);
      values.push(parseFloat(row[1]));
    });

    const ctx3 = document.getElementById('timePieChart').getContext('2d');
    new Chart(ctx3, {
      type: 'pie',
      data: {
        labels: labels,
        datasets: [{
          data: values,
          backgroundColor: [
            '#f87171', // đỏ
            '#60a5fa', // xanh dương
            '#34d399', // xanh lá
            '#facc15', // vàng
            '#a78bfa', // tím
            '#fb923c'  // cam
          ]
        }]
      },
      options: {
        responsive: true,
        plugins: {
          tooltip: {
            callbacks: {
              label: function(context) {
                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                const value = context.raw;
                const percent = ((value / total) * 100).toFixed(1);
                return `${context.label}: ${value}h (${percent}%)`;
      }
    }
  }
        }
      }
    });
  })
  .catch(err => console.error('Error loading daily_time_spent.csv:', err));


  // Map Initialization
  const map = L.map('map').setView([0, 0], 2);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      pos => {
        const { latitude: lat, longitude: lng } = pos.coords;
        map.setView([lat, lng], 15);
        L.marker([lat, lng]).addTo(map).bindPopup('Bạn đang ở đây!').openPopup();
      },
      err => {
        console.error('Geolocation error:', err);
        alert('Không thể lấy vị trí. Vui lòng bật GPS hoặc cho phép truy cập.');
      }
    );
  } else {
    alert('Trình duyệt không hỗ trợ Geolocation.');
  }
  // Fixed sensor markers
  [
    { name: 'Sensor 1', lat: 18.5204, lng: 73.8567 },
    { name: 'Sensor 2', lat: 18.5304, lng: 73.8667 },
    { name: 'Sensor 3', lat: 18.5154, lng: 73.8467 }
  ].forEach(sensor => L.marker([sensor.lat, sensor.lng]).addTo(map).bindPopup(`<b>${sensor.name}</b>`));


});

function drawClock() {
  const canvas = document.getElementById('analogClock');
  const ctx = canvas.getContext('2d');
  const radius = canvas.width / 2;
  ctx.translate(radius, radius);
  ctx.clearRect(-radius, -radius, canvas.width, canvas.height);

  // Mặt đồng hồ
  ctx.beginPath();
  ctx.arc(0, 0, radius - 8, 0, 2 * Math.PI);
  ctx.fillStyle = '#2D2D2D';
  ctx.fill();

  // Vạch số
  ctx.fillStyle = '#f0f0f0';
  ctx.font = '16px Poppins';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let num = 1; num <= 12; num++) {
    const ang = num * Math.PI / 6;
    ctx.rotate(ang);
    ctx.translate(0, -radius + 20);
    ctx.fillText(num.toString(), 0, 0);
    ctx.translate(0, radius - 20);
    ctx.rotate(-ang);
  }

  // Tính góc kim
  const now = new Date();
  let hour = now.getHours() % 12;
  let minute = now.getMinutes();
  let second = now.getSeconds();
  hour = (hour * Math.PI / 6) + (minute * Math.PI / 360) + (second * Math.PI / 21600);
  minute = (minute * Math.PI / 30) + (second * Math.PI / 1800);
  second = second * Math.PI / 30;

  // Vẽ kim
  drawHand(ctx, hour, radius * 0.5, 6);
  drawHand(ctx, minute, radius * 0.75, 4);
  drawHand(ctx, second, radius * 0.85, 2, '#FF4136');

  ctx.translate(-radius, -radius);
}

function drawHand(ctx, pos, length, width, color = '#f0f0f0') {
  ctx.beginPath();
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.strokeStyle = color;
  ctx.moveTo(0, 0);
  ctx.rotate(pos);
  ctx.lineTo(0, -length);
  ctx.stroke();
  ctx.rotate(-pos);
}

// Chạy ngay và cập nhật mỗi giây
drawClock();
setInterval(drawClock, 1000);

