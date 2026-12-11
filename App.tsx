import React from 'react';
import { StatusBar } from 'react-native';
import { Provider } from './src/store';
import Router from './src/screens';

export default function App() {
  return (
    <Provider>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <Router />
    </Provider>
  );
}
