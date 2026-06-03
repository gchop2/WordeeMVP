import { Dimensions } from 'react-native';

export const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export const Colors = {
  primary: '#2a9d8f',
  primaryDark: '#21867a',
  accent: '#e76f51',
  sand: '#e7cb8e',

  bg: '#f7f9fc',
  white: '#FFFFFF',
  text: '#333333',
  textMuted: '#8a9aaa',
  inputBg: '#f7f9fc',
  border: '#dde3ea',

  gradients: {
    welcome: ['#d4f0ed', '#f7f9fc'] as const,
    login: ['#d4f0ed', '#f7f9fc'] as const,
    signup: ['#fde9e3', '#f7f9fc'] as const,
  },
} as const;

export const Fonts = {
  title: 'Copyduck',
  body: 'LexendEca',
};
