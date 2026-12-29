// One section (tab, card) failing must not take down the page around it (2026-12-29).
// Shows a short message with "Try again"; resets when resetKey changes (for example another tab is opened).
import React from 'react';
import { Alert, Button } from 'antd';

export default class SectionBoundary extends React.Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { console.error('Section error:', error); }
  componentDidUpdate(prev) { if (this.state.failed && prev.resetKey !== this.props.resetKey) this.setState({ failed: false }); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Alert type="warning" showIcon data-testid="section-error" style={{ margin: '12px 0' }}
        message={this.props.title || 'This section could not be shown'}
        description="Something in its data was not what we expected. The rest of the page still works."
        action={<Button size="small" onClick={() => this.setState({ failed: false })}>Try again</Button>} />
    );
  }
}
