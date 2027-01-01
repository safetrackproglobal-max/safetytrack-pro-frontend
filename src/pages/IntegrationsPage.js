// Old address of the connections: they live under Settings > Connections.
import { Redirect } from 'react-router-dom';
import React from 'react';

export default function IntegrationsPage() {
  return <Redirect to="/settings/connections" />;
}
