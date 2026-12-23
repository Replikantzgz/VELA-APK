import React from 'react';
import { registerRootComponent } from 'expo';

import App from './App';
import { ErrorBoundary } from './src/ErrorBoundary';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// La ErrorBoundary evita que un fallo de pintado cierre la app.
registerRootComponent(() => React.createElement(ErrorBoundary, null, React.createElement(App)));
