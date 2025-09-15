#include <WiFi.h>
#include <FirebaseESP32.h>
#include <DHT.h>

// ======= Wi-Fi =======
#define WIFI_SSID     "Huhiha"
#define WIFI_PASSWORD "01010101"

// ======= Firebase =======
#define API_KEY      "AIzaSyD3tS02kyVmmoLMYJYSSsIoeUx3uVw0yeE"
#define DATABASE_URL "https://lab3-aeae6-default-rtdb.firebaseio.com/"

// ======= DHT11 =======
#define DHTPIN  5
#define DHTTYPE DHT11
DHT dht(DHTPIN, DHTTYPE);

// ======= GPIO =======
// Nút nhấn (kéo xuống GND khi nhấn) - dùng INPUT_PULLUP

#define remcua  19
#define den  32
#define maylanh  33
// LED (0 = tắt, 1 = sáng)

#define led1  13
#define led2  27
#define led3  14


bool  lastBtnState[3];                            // Lưu trạng thái lần quét trước
uint32_t lastDebounceMs[3] = {0, 0, 0};           // Cho chống rung
const uint16_t DEBOUNCE_MS = 40;                  // 40 ms

// ======= Firebase objects =======
FirebaseData   fbdo;
FirebaseAuth   auth;
FirebaseConfig config;

// ======= Thời gian gửi DHT =======
const uint32_t SENSOR_INTERVAL = 2000;            // 2 s
const uint32_t SENSOR_INTERVAL2 = 1000;
uint32_t lastSensorMs = 0;
uint32_t lastSensorMs2 = 0;



// ---------- SETUP ----------
void setup() {
  Serial.begin(9600);
  // Wi-Fi
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Đang kết nối Wi-Fi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500); Serial.print(".");
  }
  Serial.println("\nĐã kết nối Wi-Fi!");
  Serial.println(WiFi.localIP());

  // Firebase
  config.api_key      = API_KEY;
  config.database_url = DATABASE_URL;
  auth.user.email     = "qdung110804@gmail.com";   // nếu không dùng, để trống
  auth.user.password  = "@Abys8265";
  Firebase.begin(&config, &auth);
  Firebase.reconnectWiFi(true);

  pinMode(led1, OUTPUT);
  pinMode(led2, OUTPUT);
  pinMode(led3, OUTPUT);
  pinMode(remcua, INPUT_PULLUP);
  pinMode(den, INPUT_PULLUP);
  pinMode(maylanh, INPUT_PULLUP);
  digitalWrite(led1, LOW);
  digitalWrite(led2, LOW);
  digitalWrite(led3, LOW);

  dht.begin();
}
bool State1=false;
bool State2=false;
bool State3=false;
// ---------- LOOP ----------
void loop() {
  uint32_t now = millis();
  Serial.println(State2);
  // check if the pushbutton is pressed. xu ly nut nhan
  
  if (digitalRead(remcua) == LOW) {
    delay(150);
    State1=!State1;
    
  } 
  digitalWrite(led1, State1);

    if (digitalRead(den) == LOW) {
    delay(150);
    State2=!State2;
    
    } 
    digitalWrite(led2, State2);

    if (digitalRead(maylanh) == LOW) {
    delay(150);
    State3=!State3;
    } 
    digitalWrite(led3, State3);

    if (now - lastSensorMs2 >= SENSOR_INTERVAL2){
    lastSensorMs2 = now;
    digitalWrite(led1, State1);
    if (Firebase.setBool(fbdo, "/home/remcua", State1)) {
        Serial.printf("Đã cập nhật /home/remcua = %s\n", State1 ? "true" : "false");
      } else {
        Serial.printf("Lỗi ghi /home/remcua: %s\n", fbdo.errorReason().c_str());
      }
    if (Firebase.setBool(fbdo, "/home/den", State2)) {
        Serial.printf("Đã cập nhật /home/den = %s\n", State2 ? "true" : "false");
      } else {
        Serial.printf("Lỗi ghi /home/den: %s\n", fbdo.errorReason().c_str());
      }
    if (Firebase.setBool(fbdo, "/home/maylanh", State3)) {
        Serial.printf("Đã cập nhật /home/maylanh = %s\n", State3 ? "true" : "false");
      } else {
        Serial.printf("Lỗi ghi /home/maylanh: %s\n", fbdo.errorReason().c_str());
      }
    }
  // ── 2. Đọc gửi DHT11 mỗi 2 giây ──
  if (now - lastSensorMs >= SENSOR_INTERVAL) {
    lastSensorMs = now;
    float h = dht.readHumidity();
    float t = dht.readTemperature();              // °C
    if (isnan(h) || isnan(t)) {
      Serial.println("Lỗi đọc DHT!");
    } else {
      Serial.printf("Nhiệt độ: %.1f°C | Ẩm: %.1f%%\n", t, h);
      if (!Firebase.setFloat(fbdo, "/quan1/Nhietdo", t))
        Serial.println("Lỗi ghi nhiệt độ: " + fbdo.errorReason());
      if (!Firebase.setFloat(fbdo, "/quan1/DoAm", h))
        Serial.println("Lỗi ghi ẩm: " + fbdo.errorReason());
    }
  }
}
