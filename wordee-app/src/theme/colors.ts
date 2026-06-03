import { Dimensions } from 'react-native';

export const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export const Colors = {
  primary: '#4ECDC4',
  primaryDark: '#38B2AC',
  secondary: '#FFD93D',
  accent: '#FF6B6B',
  purple: '#B388FF',
  green: '#6BCB77',

  bg: '#FFF8F0',
  white: '#FFFFFF',
  text: '#2C3E50',
  textMuted: '#95A5A6',
  inputBg: '#F7F9FC',
  border: '#E8EDF3',

  bubbles: ['#4ECDC4', '#FFD93D', '#FF6B6B', '#B388FF', '#6BCB77', '#FFA07A', '#87CEEB'],

  gradients: {
    welcome: ['#A8EDEA', '#FED6E3'] as const,
    login: ['#E0F7FA', '#E8F5E9'] as const,
    signup: ['#EDE7F6', '#FCE4EC'] as const,
  },
} as const;
