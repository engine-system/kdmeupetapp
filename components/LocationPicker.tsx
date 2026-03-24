import * as Location from 'expo-location';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';

export interface LocationResult {
  latitude: number;
  longitude: number;
  label: string;
}

interface Props {
  visible: boolean;
  onClose: () => void;
  onConfirm: (result: LocationResult) => void;
}

// Centro do Brasil como fallback
const DEFAULT_LAT = -15.7801;
const DEFAULT_LNG = -47.9292;

function buildHTML(lat: number, lng: number) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body, #map { width: 100%; height: 100%; }

    /* Pin fixo no centro — não se move */
    #pin {
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -100%);
      z-index: 9999;
      pointer-events: none;
    }

    #gps-btn {
      position: fixed;
      bottom: 24px;
      right: 16px;
      z-index: 9999;
      width: 44px;
      height: 44px;
      background: #fff;
      border-radius: 50%;
      border: none;
      box-shadow: 0 2px 8px rgba(0,0,0,0.2);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 20px;
    }
  </style>
</head>
<body>
  <div id="map"></div>

  <!-- Pin SVG fixo -->
  <div id="pin">
    <svg width="36" height="48" viewBox="0 0 36 48" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M18 0C8.06 0 0 8.06 0 18C0 31.5 18 48 18 48C18 48 36 31.5 36 18C36 8.06 27.94 0 18 0Z" fill="#E85D24"/>
      <circle cx="18" cy="18" r="7" fill="white"/>
    </svg>
  </div>

  <button id="gps-btn" onclick="centerOnGPS()">📍</button>

  <script>
    var map = L.map('map', { zoomControl: true }).setView([${lat}, ${lng}], 15);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    function sendCenter() {
      var c = map.getCenter();
      window.ReactNativeWebView.postMessage(JSON.stringify({ lat: c.lat, lng: c.lng }));
    }

    map.on('moveend', sendCenter);
    sendCenter();

    function centerOnGPS() {
      window.ReactNativeWebView.postMessage(JSON.stringify({ requestGPS: true }));
    }

    // Recebe coordenadas GPS do RN para centralizar
    document.addEventListener('message', function(e) {
      try {
        var d = JSON.parse(e.data);
        if (d.lat && d.lng) map.setView([d.lat, d.lng], 16);
      } catch(_) {}
    });
    window.addEventListener('message', function(e) {
      try {
        var d = JSON.parse(e.data);
        if (d.lat && d.lng) map.setView([d.lat, d.lng], 16);
      } catch(_) {}
    });
  </script>
</body>
</html>
  `.trim();
}

export function LocationPicker({ visible, onClose, onConfirm }: Props) {
  const webviewRef = useRef<WebView>(null);
  const centerRef = useRef<{ lat: number; lng: number }>({ lat: DEFAULT_LAT, lng: DEFAULT_LNG });
  const [geocoding, setGeocoding] = useState(false);
  const [initialCoords, setInitialCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [mapReady, setMapReady] = useState(false);

  async function loadInitialPosition() {
    setMapReady(false);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        setInitialCoords({ lat: loc.coords.latitude, lng: loc.coords.longitude });
      } else {
        setInitialCoords({ lat: DEFAULT_LAT, lng: DEFAULT_LNG });
      }
    } catch {
      setInitialCoords({ lat: DEFAULT_LAT, lng: DEFAULT_LNG });
    }
  }

  async function handleMessage(e: WebViewMessageEvent) {
    try {
      const data = JSON.parse(e.nativeEvent.data);

      if (data.requestGPS) {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          webviewRef.current?.postMessage(
            JSON.stringify({ lat: loc.coords.latitude, lng: loc.coords.longitude })
          );
        }
        return;
      }

      if (typeof data.lat === 'number' && typeof data.lng === 'number') {
        centerRef.current = { lat: data.lat, lng: data.lng };
      }
    } catch {}
  }

  async function handleConfirm() {
    setGeocoding(true);
    try {
      const { lat, lng } = centerRef.current;
      const [place] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });

      let label = 'Local selecionado';
      if (place) {
        const partes = [place.street, place.district ?? place.subregion, place.city].filter(Boolean);
        label = partes.join(', ');
      }

      onConfirm({ latitude: lat, longitude: lng, label });
    } catch {
      onConfirm({ latitude: centerRef.current.lat, longitude: centerRef.current.lng, label: 'Local selecionado' });
    } finally {
      setGeocoding(false);
    }
  }

  const coords = initialCoords ?? { lat: DEFAULT_LAT, lng: DEFAULT_LNG };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      onShow={loadInitialPosition}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="arrow-back" size={22} color="#1A1A1A" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Onde foi visto por último?</Text>
            <Text style={styles.headerSub}>Arraste o mapa para posicionar o pin</Text>
          </View>
          <View style={{ width: 38 }} />
        </View>

        {/* Mapa */}
        <View style={styles.mapWrap}>
          {!initialCoords ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="large" color="#E85D24" />
              <Text style={styles.loadingText}>Obtendo localização...</Text>
            </View>
          ) : (
            <WebView
              ref={webviewRef}
              source={{ html: buildHTML(coords.lat, coords.lng) }}
              onMessage={handleMessage}
              onLoad={() => setMapReady(true)}
              javaScriptEnabled
              domStorageEnabled
              geolocationEnabled
              style={styles.webview}
            />
          )}
        </View>

        {/* Botão confirmar */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.confirmBtn, (!mapReady || geocoding) && styles.confirmBtnDisabled]}
            onPress={handleConfirm}
            activeOpacity={0.85}
            disabled={!mapReady || geocoding}
          >
            {geocoding ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
                <Text style={styles.confirmText}>Confirmar local</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 52,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    backgroundColor: '#FFFFFF',
  },
  closeBtn: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: '#F5F5F5',
    alignItems: 'center', justifyContent: 'center',
  },
  headerCenter: { alignItems: 'center', flex: 1 },
  headerTitle: { fontSize: 15, fontWeight: '700', color: '#1A1A1A' },
  headerSub: { fontSize: 12, color: '#AAAAAA', marginTop: 2 },
  mapWrap: { flex: 1 },
  webview: { flex: 1 },
  loadingWrap: {
    flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12,
  },
  loadingText: { fontSize: 14, color: '#AAAAAA' },
  footer: {
    padding: 16,
    paddingBottom: 32,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  confirmBtn: {
    height: 52, backgroundColor: '#E85D24', borderRadius: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  confirmBtnDisabled: { opacity: 0.6 },
  confirmText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
