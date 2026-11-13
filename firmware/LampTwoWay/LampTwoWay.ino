#include <WiFiS3.h>
#include <ArduinoHttpClient.h>
#include <ArduinoJson.h>

// Fill these in privately in Arduino IDE. Do not publish credentials.
char wifiName[] = "YOUR_WIFI_NAME";
char wifiPassword[] = "YOUR_WIFI_PASSWORD";
const char FIREBASE_EMAIL[] = "YOUR_BOARD_FIREBASE_EMAIL";
const char FIREBASE_PASSWORD[] = "YOUR_BOARD_FIREBASE_PASSWORD";

const char API_KEY[] = "AIzaSyDpHauz6aWbfRK0NYhhTcbjThVXYe0juq0";
const char AUTH_HOST[] = "identitytoolkit.googleapis.com";
const char DATABASE_HOST[] = "wififreenova-default-rtdb.firebaseio.com";
const char STATE_PATH[] = "/devices/tableLamp/on.json";

const int BUTTON_PIN = 9;
const int LED_PIN = LED_BUILTIN;
const unsigned long RETRY_MS = 15000;
const unsigned long POLL_MS = 3000;
const unsigned long TOKEN_RENEW_MS = 50UL * 60UL * 1000UL;

bool lampOn = false, stateLoaded = false, pendingUpload = false;
bool firstWifiAttempt = true, firstCloudAttempt = true;
bool wifiReadyPrinted = false;
int lastReading = HIGH, stableReading = HIGH;
unsigned long buttonChangedAt = 0;
unsigned long signedInAt = 0, lastCloudAttempt = 0;
unsigned long lastWifiAttempt = 0, lastPoll = 0;
unsigned long pollDelay = POLL_MS;
String idToken;

int httpsRequest(const char* host, const String& path,
                 const char* method, const String& body,
                 String& response) {
  WiFiSSLClient secureClient;
  HttpClient http(secureClient, host, 443);
  http.setHttpResponseTimeout(10000);
  int result;
  if (strcmp(method, "POST") == 0)
    result = http.post(path, "application/json", body);
  else if (strcmp(method, "PUT") == 0)
    result = http.put(path, "application/json", body);
  else result = http.get(path);
  if (result != 0) { http.stop(); return result; }
  int status = http.responseStatusCode();
  if (status > 0) response = http.responseBody();
  http.stop();
  return status;
}

bool signIn() {
  Serial.println("Signing in to Firebase...");
  JsonDocument login;
  login["email"] = FIREBASE_EMAIL;
  login["password"] = FIREBASE_PASSWORD;
  login["returnSecureToken"] = true;
  String body, response;
  serializeJson(login, body);
  int status = httpsRequest(AUTH_HOST,
    String("/v1/accounts:signInWithPassword?key=") + API_KEY,
    "POST", body, response);
  JsonDocument result;
  DeserializationError error = deserializeJson(result, response);
  if (status != 200 || error || !result["idToken"].is<const char*>()) {
    Serial.print("Firebase sign-in failed. HTTP: ");
    Serial.println(status);
    if (!error) {
      const char* message = result["error"]["message"] | "Invalid response";
      Serial.println(message);
    }
    return false;
  }
  idToken = result["idToken"].as<String>();
  signedInAt = millis();
  Serial.println("Firebase sign-in successful.");
  return true;
}

String databasePath() { return String(STATE_PATH) + "?auth=" + idToken; }

// Used at startup AND repeatedly, to receive website commands.
bool readCloudState() {
  String response;
  int status = httpsRequest(DATABASE_HOST, databasePath(), "GET", "", response);
  if (status != 200) {
    Serial.print("Database read failed. HTTP: "); Serial.println(status);
    if (status == 401) idToken = "";
    return false;
  }
  response.trim();
  bool nextState;
  if (response == "true") nextState = true;
  else if (response == "false") nextState = false;
  else if (response == "null" && !stateLoaded) {
    nextState = false;
    pendingUpload = true;
  } else {
    Serial.println("Expected a true/false value in Firebase.");
    return false;
  }
  bool initial = !stateLoaded;
  bool changed = nextState != lampOn;
  lampOn = nextState;
  digitalWrite(LED_PIN, lampOn ? HIGH : LOW);
  stateLoaded = true;
  if (initial || changed) {
    Serial.println(lampOn ? "Cloud -> LED ON" : "Cloud -> LED OFF");
  }
  if (initial) Serial.println("Ready. Use D9 or the website ON/OFF buttons.");
  return true;
}

bool uploadState() {
  String response;
  int status = httpsRequest(DATABASE_HOST, databasePath(), "PUT",
                            lampOn ? "true" : "false", response);
  if (status == 200) {
    Serial.println(lampOn ? "Firebase updated: ON" : "Firebase updated: OFF");
    return true;
  }
  Serial.print("Database upload failed. HTTP: "); Serial.println(status);
  if (status == 401) idToken = "";
  return false;
}

void checkButton() {
  int reading = digitalRead(BUTTON_PIN);
  if (reading != lastReading) {
    buttonChangedAt = millis(); lastReading = reading;
  }
  if (millis() - buttonChangedAt >= 40 && reading != stableReading) {
    stableReading = reading;
    if (stableReading == LOW && stateLoaded) {
      lampOn = !lampOn;
      digitalWrite(LED_PIN, lampOn ? HIGH : LOW);
      pendingUpload = true; firstCloudAttempt = true;
      Serial.println(lampOn ? "Local LED: ON" : "Local LED: OFF");
    }
  }
}

void setup() {
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, LOW);
  Serial.begin(115200);
  unsigned long started = millis();
  while (!Serial && millis() - started < 3000) {}
  Serial.println("Starting two-way Firebase lamp test.");
  Serial.println("Wait for Ready. Hold D9 until the LED responds.");
}

void loop() {
  checkButton();
  if (WiFi.status() != WL_CONNECTED) {
    wifiReadyPrinted = false;
    if (firstWifiAttempt || millis() - lastWifiAttempt >= RETRY_MS) {
      firstWifiAttempt = false;
      Serial.println("Connecting to Wi-Fi...");
      WiFi.begin(wifiName, wifiPassword);
      lastWifiAttempt = millis();
    }
    return;
  }
  if (WiFi.localIP() == IPAddress(0, 0, 0, 0)) return;
  if (!wifiReadyPrinted) {
    wifiReadyPrinted = true;
    Serial.print("Wi-Fi ready. IP: "); Serial.println(WiFi.localIP());
    firstCloudAttempt = true;
  }
  if (idToken.length() > 0 && millis() - signedInAt >= TOKEN_RENEW_MS) {
    idToken = ""; firstCloudAttempt = true;
  }

  // Finish debouncing before beginning another blocking request.
  if (stateLoaded && (lastReading != stableReading ||
                     millis() - buttonChangedAt < 40)) return;

  // Pending physical changes take priority over reading a remote value.
  if (idToken.length() == 0 || !stateLoaded || pendingUpload) {
    if (!firstCloudAttempt && millis() - lastCloudAttempt < RETRY_MS) return;
    firstCloudAttempt = false;
    if (idToken.length() == 0 && !signIn()) {
      lastCloudAttempt = millis(); return;
    }
    if (!stateLoaded && !readCloudState()) {
      lastCloudAttempt = millis(); return;
    }
    if (pendingUpload && uploadState()) pendingUpload = false;
    lastCloudAttempt = millis();
    lastPoll = millis();
    return;
  }

  // Allow release detection before polling. A held button toggles only once.
  if (stableReading == LOW) return;
  if (millis() - lastPoll >= pollDelay) {
    bool ok = readCloudState();
    pollDelay = ok ? POLL_MS : RETRY_MS;
    lastPoll = millis();
    if (!ok && idToken.length() == 0) {
      firstCloudAttempt = false;
      lastCloudAttempt = millis();
    }
  }
}
