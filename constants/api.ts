import { Platform } from 'react-native';

// Em desenvolvimento: Android Emulator usa 10.0.2.2, iOS Simulator usa localhost
const DEV_HOST = '192.168.5.110';

export const API_BASE_URL = __DEV__
  ? `http://${DEV_HOST}:3000`
  : 'https://sua-api-em-producao.com';
