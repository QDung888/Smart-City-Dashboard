// Hàm helper đổi src của <img>
function toggleImage(imgEl, onSrc, offSrc, isOn) {
  imgEl.src = isOn ? onSrc : offSrc;
}

// Định nghĩa mapping giữa checkbox, img và path trên RTDB
const devices = {
  curtain: {
    chkId: 'curtainSwitch',
    imgId: 'curtainImg',
    onSrc:  'images/curtain_on.png',
    offSrc: 'images/curtain_off.png',
    dbPath: '/home/remcua'
  },
  light: {
    chkId: 'lightSwitch',
    imgId: 'lightImg',
    onSrc:  'images/light_on.png',
    offSrc: 'images/light_off.png',
    dbPath: '/home/den'
  },
  ac: {
    chkId: 'acSwitch',
    imgId: 'acImg',
    onSrc:  'images/ac_on.png',
    offSrc: 'images/ac_off.png',
    dbPath: '/home/maylanh'
  }
};

window.onload = function() {
  const db = firebase.database();

  Object.values(devices).forEach(device => {
    const chk = document.getElementById(device.chkId);
    const img = document.getElementById(device.imgId);

    // 1) Khi người dùng toggle, ghi lên RTDB
    chk.addEventListener('change', e => {
      const isOn = e.target.checked;
      // Cập nhật image ngay lập tức
      toggleImage(img, device.onSrc, device.offSrc, isOn);
      // Ghi trạng thái mới lên Firebase
      db.ref(device.dbPath).set(isOn);
    });

    // 2) Lắng nghe thay đổi từ RTDB
    db.ref(device.dbPath).on('value', snapshot => {
      const val = snapshot.val();
      if (typeof val === 'boolean') {
        // Nếu giá trị khác trạng thái hiện tại, cập nhật checkbox & image
        if (chk.checked !== val) {
          chk.checked = val;
          toggleImage(img, device.onSrc, device.offSrc, val);
        }
      }
    });
  });
};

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