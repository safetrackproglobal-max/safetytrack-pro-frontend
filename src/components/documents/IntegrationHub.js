// src/components/documents/IntegrationHub.jsx
// External system connectors. Channels and webhooks live here; files, mail, signatures, customer systems and reporting in DocLinks.js;
// sign-in, HR / ERP lists and API keys on their own pages under Settings.

import React, { useState, useEffect, useCallback } from 'react';
import {
  Card, Row, Col, Button, Space, Input, Select, Table, Tag,
  Modal, Form, message, Popconfirm, Drawer, Descriptions,
  Tabs, Timeline, Avatar, List, Badge, Tooltip, Progress,
  Switch, Empty, Spin, Alert, Divider, Typography, Collapse,
  Checkbox, Radio, Slider, DatePicker, InputNumber, Segmented,
  Statistic, Result, Steps, Upload, Tree, Transfer, Cascader,
  Statistic as AntStat, FloatButton, QRCode
} from 'antd';
import {
  ApiOutlined, LinkOutlined, DisconnectOutlined, SyncOutlined, FileProtectOutlined, 
  CloudServerOutlined, DatabaseOutlined, FileTextOutlined,
  CheckCircleOutlined, CloseCircleOutlined, WarningOutlined,
  InfoCircleOutlined, ClockCircleOutlined, ThunderboltOutlined,
  RocketOutlined, SettingOutlined, SaveOutlined, PlayCircleOutlined,
  DeleteOutlined, EditOutlined, EyeOutlined, PlusOutlined,
  ReloadOutlined, DownloadOutlined, UploadOutlined, ExportOutlined, FundOutlined, 
  ImportOutlined, SafetyCertificateOutlined, LockOutlined,
  UnlockOutlined, MailOutlined, BellOutlined, MessageOutlined,
  TeamOutlined, UserOutlined, GlobalOutlined, AppstoreOutlined,
  FolderOutlined, FilePdfOutlined, FileWordOutlined,
  FileExcelOutlined, ApiOutlined as ApiIcon, CloudOutlined,
  DeploymentUnitOutlined, ClusterOutlined, NodeIndexOutlined,
  ApartmentOutlined, SwapOutlined, HistoryOutlined,
  FilterOutlined, SearchOutlined, BugOutlined, CodeOutlined,
  KeyOutlined, SafetyOutlined, BankOutlined, MedicineBoxOutlined,
  CopyOutlined
} from '@ant-design/icons';
import documentService from '../../services/documentService';
import { useAuth } from '../../context/AuthContext';
import { useHistory } from 'react-router-dom';
import DocLinkDrawer, { useDocLinks, FEEDS, LINK_STATE } from './DocLinks';
import ApiAndWebhooks from '../enterprise/ApiAndWebhooks';
import './IntegrationHub.css';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;
const { TabPane } = Tabs;
const { Panel } = Collapse;
const { TextArea } = Input;

// ============================================================
// CONSTANTS
// ============================================================

const INTEGRATION_CATEGORIES = {
  storage: { label: 'Storage & Files', icon: <CloudServerOutlined />, color: '#1890ff' },
  communication: { label: 'Communication', icon: <MessageOutlined />, color: '#52c41a' },
  productivity: { label: 'Productivity', icon: <AppstoreOutlined />, color: '#722ed1' },
  crm: { label: 'CRM & Sales', icon: <TeamOutlined />, color: '#faad14' },
  erp: { label: 'ERP & Finance', icon: <BankOutlined />, color: '#13c2c2' },
  identity: { label: 'Identity & SSO', icon: <KeyOutlined />, color: '#eb2f96' },
  esignature: { label: 'E-Signature', icon: <FileProtectOutlined />, color: '#fa541c' },
  custom: { label: 'Custom & API', icon: <CodeOutlined />, color: '#616b78' }
};

// Cards whose set-up is a page of its own
const ELSEWHERE = {
  okta: ['/settings/enterprise', 'Set up sign-in'], azure_ad: ['/settings/enterprise', 'Set up sign-in'], auth0: ['/settings/enterprise', 'Set up sign-in'],
  sap: ['/settings/connections', 'Set up lists'], oracle: ['/settings/connections', 'Set up lists'], rest_api: ['/settings/api', 'Make a key'],
};
const isLink = (key) => !!FEEDS[key] || ['sharepoint', 'onedrive', 'google_drive', 'dropbox', 'outlook', 'gmail', 'docusign', 'adobe_sign', 'salesforce', 'hubspot'].includes(key);
const URL_HELP = {
  slack: 'Slack: Apps > Incoming Webhooks > Add to a channel, then copy the Webhook URL.',
  teams: 'Microsoft Teams: channel > Workflows > "Post to a channel when a webhook request is received", then copy the URL.',
  zapier: 'Zapier: create a Zap with the trigger "Webhooks by Zapier > Catch Hook" and copy its URL.',
  make: 'Make: add a "Webhooks > Custom webhook" module and copy its address.',
  webhook: 'Any https address that accepts a JSON POST. Requests are signed with your secret (header X-SafeTrack-Signature).'
};

const AVAILABLE_INTEGRATIONS = {
  sharepoint: {
    id: 'sharepoint',
    name: 'SharePoint',
    category: 'storage',
    description: 'Files from a SharePoint library come in as drafts. Approved documents go back.',
    icon: <FileWordOutlined />,
    color: '#0078d4',
    popularity: 95
  },
  google_drive: {
    id: 'google_drive',
    name: 'Google Drive',
    category: 'storage',
    description: 'Keep a Drive folder and your documents in step',
    icon: <CloudServerOutlined />,
    color: '#4285f4',
    popularity: 90
  },
  dropbox: {
    id: 'dropbox',
    name: 'Dropbox',
    category: 'storage',
    description: 'Keep a Dropbox folder and your documents in step',
    icon: <FolderOutlined />,
    color: '#0061ff',
    popularity: 75
  },
  onedrive: {
    id: 'onedrive',
    name: 'OneDrive',
    category: 'storage',
    description: 'Keep a OneDrive folder and your documents in step',
    icon: <CloudOutlined />,
    color: '#0078d4',
    popularity: 85
  },
  slack: {
    id: 'slack',
    name: 'Slack',
    category: 'communication',
    description: 'Document news in a Slack channel',
    icon: <MessageOutlined />,
    color: '#4a154b',
    popularity: 88
  },
  teams: {
    id: 'teams',
    name: 'Microsoft Teams',
    category: 'communication',
    description: 'Document news in a Teams channel',
    icon: <TeamOutlined />,
    color: '#6264a7',
    popularity: 82
  },
  gmail: {
    id: 'gmail',
    name: 'Gmail',
    category: 'communication',
    description: 'Attachments under a Gmail label become draft documents',
    icon: <MailOutlined />,
    color: '#ea4335',
    popularity: 70
  },
  outlook: {
    id: 'outlook',
    name: 'Outlook',
    category: 'communication',
    description: 'Attachments in an Outlook folder become draft documents',
    icon: <MailOutlined />,
    color: '#0078d4',
    popularity: 80
  },
  docusign: {
    id: 'docusign',
    name: 'DocuSign',
    category: 'esignature',
    description: 'Send a document for signature. The signed PDF comes back.',
    icon: <FileProtectOutlined />,
    color: '#ffc82e',
    popularity: 92
  },
  adobe_sign: {
    id: 'adobe_sign',
    name: 'Adobe Sign',
    category: 'esignature',
    description: 'Send a document for signature. The signed PDF comes back.',
    icon: <FileProtectOutlined />,
    color: '#ff0000',
    popularity: 78
  },
  salesforce: {
    id: 'salesforce',
    name: 'Salesforce',
    category: 'crm',
    description: 'Put documents on accounts, deals and other records',
    icon: <TeamOutlined />,
    color: '#00a1e0',
    popularity: 85
  },
  hubspot: {
    id: 'hubspot',
    name: 'HubSpot',
    category: 'crm',
    description: 'Put documents on contacts, companies and deals',
    icon: <TeamOutlined />,
    color: '#ff7a59',
    popularity: 72
  },
  sap: {
    id: 'sap',
    name: 'SAP',
    category: 'erp',
    description: 'People, suppliers and equipment come in from SAP',
    icon: <BankOutlined />,
    color: '#0faaff',
    popularity: 88
  },
  oracle: {
    id: 'oracle',
    name: 'Oracle',
    category: 'erp',
    description: 'People, suppliers and equipment come in from Oracle',
    icon: <DatabaseOutlined />,
    color: '#f80000',
    popularity: 75
  },
  okta: {
    id: 'okta',
    name: 'Okta',
    category: 'identity',
    description: 'Your people sign in with their Okta account',
    icon: <KeyOutlined />,
    color: '#007dc1',
    popularity: 90
  },
  azure_ad: {
    id: 'azure_ad',
    name: 'Microsoft Entra ID (Azure AD)',
    category: 'identity',
    description: 'Your people sign in with their Microsoft work account',
    icon: <SafetyOutlined />,
    color: '#0078d4',
    popularity: 92
  },
  auth0: {
    id: 'auth0',
    name: 'Auth0',
    category: 'identity',
    description: 'Your people sign in through Auth0',
    icon: <KeyOutlined />,
    color: '#eb5424',
    popularity: 78
  },
  zapier: {
    id: 'zapier',
    name: 'Zapier',
    category: 'productivity',
    description: 'Start a Zap when a document changes',
    icon: <ThunderboltOutlined />,
    color: '#ff4f00',
    popularity: 82
  },
  make: {
    id: 'make',
    name: 'Make (Integromat)',
    category: 'productivity',
    description: 'Start a scenario when a document changes',
    icon: <RocketOutlined />,
    color: '#6d00cc',
    popularity: 70
  },
  tableau: {
    id: 'tableau',
    name: 'Tableau',
    category: 'productivity',
    description: 'Safety figures in your Tableau dashboards',
    icon: <FundOutlined />,
    color: '#e97627',
    popularity: 75
  },
  power_bi: {
    id: 'power_bi',
    name: 'Power BI',
    category: 'productivity',
    description: 'Safety figures in your Power BI reports',
    icon: <FundOutlined />,
    color: '#f2c811',
    popularity: 80
  },
  excel: {
    id: 'excel',
    name: 'Excel',
    category: 'productivity',
    description: 'Safety figures in a workbook that updates itself',
    icon: <FileExcelOutlined />,
    color: '#107c41',
    popularity: 79
  },
  webhook: {
    id: 'webhook',
    name: 'Custom Webhook',
    category: 'custom',
    description: 'Document news to any address of yours',
    icon: <ApiOutlined />,
    color: '#616b78',
    popularity: 65
  },
  rest_api: {
    id: 'rest_api',
    name: 'REST API',
    category: 'custom',
    description: 'Read and write records from your own programs',
    icon: <ApiIcon />,
    color: '#616b78',
    popularity: 88
  }
};

const CONNECTION_STATUS = {
  connected: { label: 'Connected', color: 'success', icon: <CheckCircleOutlined /> },
  disconnected: { label: 'Not Connected', color: 'default', icon: <DisconnectOutlined /> },
  error: { label: 'Error', color: 'error', icon: <CloseCircleOutlined /> },
  connecting: { label: 'Connecting...', color: 'processing', icon: <SyncOutlined spin /> },
  expired: { label: 'Token Expired', color: 'warning', icon: <WarningOutlined /> }
};

// ============================================================
// MAIN COMPONENT
// ============================================================

const IntegrationHub = ({
  companyId = null,
  embedded = false,
  onUpdate = null
}) => {
  const { user } = useAuth();
  const history = useHistory();
  const [links, loadLinks] = useDocLinks();
  const [linkId, setLinkId] = useState(null);
  const isAdmin = user?.user_type === 'admin' && !!user?.company_id;
  const mayChange = !user?.company_id || isAdmin;

  // ============================================================
  // STATE
  // ============================================================
  
  const [loading, setLoading] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [activeTab, setActiveTab] = useState('integrations');
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchText, setSearchText] = useState('');
  const [integrations, setIntegrations] = useState([]);
  const [webhooks, setWebhooks] = useState([]);
  const [activity, setActivity] = useState([]);
  const [stats, setStats] = useState({});
  
  // UI State
  const [configModalVisible, setConfigModalVisible] = useState(false);
  const [webhookModalVisible, setWebhookModalVisible] = useState(false);
  const [detailDrawerVisible, setDetailDrawerVisible] = useState(false);
  const [selectedIntegration, setSelectedIntegration] = useState(null);
  const [selectedWebhook, setSelectedWebhook] = useState(null);
  
  // Config form state
  const [configValues, setConfigValues] = useState({});
  
  // Forms
  const [configForm] = Form.useForm();
  const [webhookForm] = Form.useForm();

  // ============================================================
  // DATA FETCHING
  // ============================================================
  
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [
        integrationsData,
        webhooksData,
        activityData,
        statsData
      ] = await Promise.all([
        documentService.getIntegrations({ company_id: companyId }),
        documentService.getWebhooks({ company_id: companyId }),
        documentService.getIntegrationActivity({ company_id: companyId, limit: 50 }),
        documentService.getIntegrationStats({ company_id: companyId })
      ]);
      
      setIntegrations(integrationsData.integrations || []);
      setWebhooks(webhooksData.webhooks || []);
      setActivity(activityData.activities || []);
      setStats(statsData);
      
    } catch (error) {
      console.error('Failed to load integration data:', error);
      message.error('Failed to load integration data');
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  // ============================================================
  // HANDLERS
  // ============================================================
  
  const handleConnect = async (integrationId) => {
    const integration = AVAILABLE_INTEGRATIONS[integrationId];
    setSelectedIntegration(integration);
    setConfigModalVisible(true);
    
    // Load existing config
    const existing = integrations.find(i => i.integration_id === integrationId);
    configForm.resetFields();
    if (existing) {
      configForm.setFieldsValue({ events: existing.config?.events });
    }
  };
  
  const handleSaveConfig = async (values) => {
    setConnecting(true);
    try {
      const result = await documentService.connectIntegration({
        integration_id: selectedIntegration.id,
        config: values,
        company_id: companyId
      });
      
      if (result.requires_oauth) {
        // Open OAuth flow
        const oauthUrl = result.oauth_url;
        const popup = window.open(oauthUrl, 'oauth', 'width=600,height=700');
        
        // Listen for OAuth completion
        const checkClosed = setInterval(() => {
          if (popup?.closed) {
            clearInterval(checkClosed);
            loadData();
          }
        }, 1000);
        
        message.info('Complete authorization in the popup window');
      } else {
        message.success(`${selectedIntegration.name} connected successfully`);
        setConfigModalVisible(false);
        configForm.resetFields();
        loadData();
      }
      
      if (onUpdate) onUpdate();
      
    } catch (error) {
      console.error('Failed to connect:', error);
      message.error(error.response?.data?.error || error.message || 'Failed to connect integration');
    } finally {
      setConnecting(false);
    }
  };
  
  const handleDisconnect = async (integrationId) => {
    Modal.confirm({
      title: 'Disconnect Integration',
      content: 'Are you sure you want to disconnect this integration? Sync will stop.',
      okText: 'Disconnect',
      okType: 'danger',
      onOk: async () => {
        try {
          await documentService.disconnectIntegration(integrationId, { 
            company_id: companyId 
          });
          message.success('Integration disconnected');
          loadData();
          if (onUpdate) onUpdate();
        } catch (error) {
          message.error('Failed to disconnect');
        }
      }
    });
  };
  
  const handleTestConnection = async (integrationId) => {
    try {
      const result = await documentService.testIntegration(integrationId, { 
        company_id: companyId 
      });
      
      if (result.success) {
        message.success('Connection test successful');
      } else {
        message.error(`Connection test failed: ${result.error}`);
      }
      
    } catch (error) {
      message.error('Connection test failed');
    }
  };
  
  const handleCreateWebhook = async (values) => {
    try {
      await documentService.createWebhook({
        ...values,
        company_id: companyId
      });
      message.success('Webhook created');
      setWebhookModalVisible(false);
      webhookForm.resetFields();
      loadData();
    } catch (error) {
      message.error(error.response?.data?.error || 'Failed to create webhook');
    }
  };
  
  const handleDeleteWebhook = async (webhookId) => {
    try {
      await documentService.deleteWebhook(webhookId);
      message.success('Webhook deleted');
      loadData();
    } catch (error) {
      message.error(error.response?.data?.error || 'Failed to delete webhook');
    }
  };
  
  const handleTestWebhook = async (webhookId) => {
    try {
      await documentService.testWebhook(webhookId);
      message.success('Test payload sent successfully');
    } catch (error) {
      message.error('Webhook test failed');
    }
  };
  
  // ============================================================
  // EFFECTS
  // ============================================================
  
  useEffect(() => {
    loadData();
  }, [loadData]);

  // ============================================================
  // HELPERS
  // ============================================================
  
  const getIntegrationStatus = (integrationId) => {
    const connected = integrations.find(i => i.integration_id === integrationId);
    return connected?.status || 'disconnected';
  };
  
  // the connection behind a card of DocLinks: the one that needs attention first
  const linksOf = (key) => ((links && links.data) || []).filter((c) => (FEEDS[key] ? c.kind === 'feed' : c.provider === key));
  const connectedCount = integrations.filter(i => i.status === 'connected').length + ((links && links.data) || []).filter((c) => c.active).length;
  const openCard = (key, integration) => {
    if (isLink(key)) setLinkId(key);
    else if (ELSEWHERE[key]) { if (isAdmin) history.push(ELSEWHERE[key][0]); else message.info('An administrator of your company sets this up in Settings.'); }
    else { setSelectedIntegration(integration); setDetailDrawerVisible(true); }
  };
  
  const getStatusConfig = (status) => CONNECTION_STATUS[status] || CONNECTION_STATUS.disconnected;
  
  const formatDate = (date) => {
    if (!date) return 'N/A';
    try {
      return new Date(date).toLocaleString();
    } catch {
      return 'Invalid';
    }
  };
  
  const getFilteredIntegrations = () => {
    return Object.entries(AVAILABLE_INTEGRATIONS).filter(([key, value]) => {
      // Category filter
      if (activeCategory !== 'all' && value.category !== activeCategory) return false;
      
      // Search filter
      if (searchText) {
        const search = searchText.toLowerCase();
        return (
          value.name.toLowerCase().includes(search) ||
          value.description.toLowerCase().includes(search)
        );
      }
      
      return true;
    }).sort((a, b) => b[1].popularity - a[1].popularity);
  };

  // ============================================================
  // RENDER FUNCTIONS
  // ============================================================
  
  const renderStats = () => (
    <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
      <Col xs={24} sm={12} md={6}>
        <Card size="small" className="integration-stat-card">
          <AntStat
            title="Connected"
            value={connectedCount}
            prefix={<LinkOutlined />}
            valueStyle={{ color: '#237804' }}
          />
        </Card>
      </Col>
      <Col xs={24} sm={12} md={6}>
        <Card size="small" className="integration-stat-card">
          <AntStat
            title="Available"
            value={Object.keys(AVAILABLE_INTEGRATIONS).length}
            prefix={<AppstoreOutlined />}
            valueStyle={{ color: '#1260cc' }}
          />
        </Card>
      </Col>
      <Col xs={24} sm={12} md={6}>
        <Card size="small" className="integration-stat-card">
          <AntStat
            title="Active Webhooks"
            value={webhooks.filter(w => w.enabled).length}
            prefix={<ApiOutlined />}
            valueStyle={{ color: '#722ed1' }}
          />
        </Card>
      </Col>
      <Col xs={24} sm={12} md={6}>
        <Card size="small" className="integration-stat-card">
          <AntStat
            title="Documents moved"
            value={stats.documents_moved || 0}
            prefix={<ThunderboltOutlined />}
            valueStyle={{ color: '#874d00' }}
          />
        </Card>
      </Col>
    </Row>
  );
  
  const renderIntegrationsTab = () => (
    <div>
      {/* Filters */}
      <Card size="small" style={{ marginBottom: 16 }}>
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} md={12}>
            <Input.Search
              placeholder="Search integrations..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              prefix={<SearchOutlined />}
              allowClear
            />
          </Col>
          <Col xs={24} md={12}>
            <Space wrap>
              <Button
                size="small"
                type={activeCategory === 'all' ? 'primary' : 'default'}
                onClick={() => setActiveCategory('all')}
              >
                All
              </Button>
              {Object.entries(INTEGRATION_CATEGORIES).map(([key, value]) => (
                <Button
                  key={key}
                  size="small"
                  type={activeCategory === key ? 'primary' : 'default'}
                  icon={value.icon}
                  onClick={() => setActiveCategory(key)}
                >
                  {value.label}
                </Button>
              ))}
            </Space>
          </Col>
        </Row>
      </Card>
      
      {/* Integrations Grid */}
      <Row gutter={[16, 16]}>
        {getFilteredIntegrations().map(([key, integration]) => {
          const status = getIntegrationStatus(key);
          const statusConfig = getStatusConfig(status);
          const mine = isLink(key) ? linksOf(key) : [];
          const connected = status === 'connected' || mine.length > 0;
          const worst = ['problem', 'off', 'new', 'ok'].find((x) => mine.some((c) => (c.state || 'ok') === x));
          
          return (
            <Col xs={24} sm={12} lg={8} xl={6} key={key}>
              <Card
                hoverable
                size="small"
                className={`integration-card ${connected ? 'connected' : ''}`}
                onClick={() => openCard(key, integration)}
              >
                <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
                  <div 
                    className="integration-icon"
                    style={{ 
                      backgroundColor: integration.color + '20',
                      color: integration.color
                    }}
                  >
                    {integration.icon}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 500, fontSize: 14 }}>{integration.name}</div>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {INTEGRATION_CATEGORIES[integration.category]?.label}
                    </Text>
                  </div>
                  {connected && (
                    <Tooltip title="Connected">
                      <CheckCircleOutlined style={{ color: '#52c41a', fontSize: 16 }} />
                    </Tooltip>
                  )}
                </div>
                
                <Text 
                  type="secondary" 
                  style={{ fontSize: 12, display: 'block', marginBottom: 12, minHeight: 32 }}
                  ellipsis={{ rows: 2 }}
                >
                  {integration.description}
                </Text>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  {mine.length > 0 ? <Tag color={LINK_STATE[worst][0]}>{LINK_STATE[worst][1]}</Tag>
                    : ELSEWHERE[key] ? <Tag>In Settings</Tag>
                      : <Tag color={statusConfig.color} icon={statusConfig.icon}>{statusConfig.label}</Tag>}
                  <Button
                    size="small"
                    type={connected || ELSEWHERE[key] ? 'default' : 'primary'}
                    aria-label={`${integration.name}: ${ELSEWHERE[key] ? ELSEWHERE[key][1] : connected ? 'Manage' : 'Connect'}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isLink(key) || ELSEWHERE[key] || connected || !mayChange) openCard(key, integration);
                      else handleConnect(key);
                    }}
                  >
                    {ELSEWHERE[key] ? ELSEWHERE[key][1] : connected ? 'Manage' : 'Connect'}
                  </Button>
                </div>
              </Card>
            </Col>
          );
        })}
      </Row>
      
      {getFilteredIntegrations().length === 0 && (
        <Empty description="No integrations found" />
      )}
    </div>
  );
  
  const renderWebhooksTab = () => (
    <Card
      title={
        <Space>
          <ApiOutlined />
          <span>Webhooks</span>
          <Badge count={webhooks.length} style={{ backgroundColor: '#722ed1' }} />
        </Space>
      }
      size="small"
      extra={
        <Button
          type="primary"
          size="small"
          icon={<PlusOutlined />}
          onClick={() => setWebhookModalVisible(true)}
        >
          Create Webhook
        </Button>
      }
    >
      {webhooks.length > 0 ? (
        <List
          dataSource={webhooks}
          renderItem={(webhook) => (
            <List.Item
              actions={[
                <Tooltip key="test" title="Test">
                  <Button
                    type="text"
                    size="small"
                    icon={<PlayCircleOutlined />}
                    onClick={() => handleTestWebhook(webhook.id)}
                  />
                </Tooltip>,
                <Tooltip key="logs" title="Logs">
                  <Button
                    type="text"
                    size="small"
                    icon={<HistoryOutlined />}
                    aria-label="Logs"
                    onClick={() => setActiveTab('activity')}
                  />
                </Tooltip>,
                <Popconfirm
                  key="delete"
                  title="Delete this webhook?"
                  onConfirm={() => handleDeleteWebhook(webhook.id)}
                >
                  <Button type="text" size="small" icon={<DeleteOutlined />} danger />
                </Popconfirm>
              ]}
            >
              <List.Item.Meta
                avatar={
                  <Avatar 
                    icon={<ApiOutlined />}
                    style={{ backgroundColor: webhook.enabled ? '#722ed1' : '#d9d9d9' }}
                  />
                }
                title={
                  <Space>
                    <span>{webhook.name}</span>
                    <Tag color={webhook.enabled ? 'green' : 'default'}>
                      {webhook.enabled ? 'Active' : 'Disabled'}
                    </Tag>
                  </Space>
                }
                description={
                  <div>
                    <Text code style={{ fontSize: 12 }}>
                      {webhook.url}
                    </Text>
                    <div style={{ fontSize: 12, color: '#616b78', marginTop: 4 }}>
                      Events: {(webhook.events || []).join(', ')}
                    </div>
                    <div style={{ fontSize: 12, color: '#616b78' }}>
                      Last triggered: {formatDate(webhook.last_triggered_at)}
                    </div>
                  </div>
                }
              />
              <Switch 
                checked={webhook.enabled} 
                size="small"
                onChange={async (checked) => {
                  try {
                    await documentService.toggleWebhook(webhook.id, checked);
                    loadData();
                  } catch (error) {
                    message.error('Failed to toggle webhook');
                  }
                }}
              />
            </List.Item>
          )}
        />
      ) : (
        <Empty description="No webhooks configured">
          <Button 
            type="primary" 
            icon={<PlusOutlined />}
            onClick={() => setWebhookModalVisible(true)}
          >
            Create First Webhook
          </Button>
        </Empty>
      )}
    </Card>
  );
  
  const renderApiKeysTab = () => (isAdmin ? <ApiAndWebhooks /> : (
    <Alert type="info" showIcon message="API keys belong to a company" description="An administrator of your company makes them here or in Settings, API and webhooks." />
  ));
  
  const renderActivityTab = () => (
    <Card title="Integration Activity" size="small">
      {activity.length > 0 ? (
        <Timeline
          items={activity.map((item) => ({
            color: 
              item.status === 'success' ? 'green' :
              item.status !== 'success' ? 'red' : 'blue',
            children: (
              <div>
                <Space>
                  <Avatar 
                    size="small"
                    icon={AVAILABLE_INTEGRATIONS[item.integration_id]?.icon}
                    style={{ 
                      backgroundColor: AVAILABLE_INTEGRATIONS[item.integration_id]?.color 
                    }}
                  />
                  <Text strong>{item.integration_name || item.integration_id}</Text>
                  <Tag color={
                    item.status === 'success' ? 'green' :
                    item.status !== 'success' ? 'red' : 'blue'
                  }>
                    {item.action}
                  </Tag>
                </Space>
                <div style={{ fontSize: 12, color: '#595959', marginTop: 4 }}>
                  {item.description}
                </div>
                <div style={{ fontSize: 12, color: '#616b78' }}>
                  {formatDate(item.created_at)}
                  {item.duration && ` • ${item.duration}ms`}
                </div>
              </div>
            )
          }))}
        />
      ) : (
        <Empty description="No integration activity yet" />
      )}
    </Card>
  );

  // ============================================================
  // MODALS
  // ============================================================
  
  const renderConfigModal = () => (
    <Modal
      title={
        <Space>
          {selectedIntegration?.icon}
          <span>Configure {selectedIntegration?.name}</span>
        </Space>
      }
      open={configModalVisible}
      onCancel={() => {
        setConfigModalVisible(false);
        configForm.resetFields();
      }}
      footer={null}
      width={600}
    >
      {selectedIntegration && (
        <>
          <Alert
            message={selectedIntegration.description}
            description={URL_HELP[selectedIntegration.id]}
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
          />
          
          <Form
            form={configForm}
            layout="vertical"
            onFinish={handleSaveConfig}
          >
            <Form.Item
              name="url"
              label="Address (https)"
              rules={[{ required: true, message: 'Paste the address' }, { pattern: /^https:\/\//, message: 'The address must start with https://' }]}
            >
              <Input placeholder="https://..." />
            </Form.Item>

            {selectedIntegration.id !== 'slack' && selectedIntegration.id !== 'teams' && (
              <Form.Item name="secret" label="Signing secret (optional)">
                <Input.Password placeholder="Used to sign each request" />
              </Form.Item>
            )}

            <Form.Item name="events" label="Send these events" initialValue={['document.created', 'document.updated', 'document.approved', 'document.deleted']}>
              <Select mode="multiple">
                <Option value="document.created">Document created</Option>
                <Option value="document.updated">Document updated</Option>
                <Option value="document.approved">Document approved or published</Option>
                <Option value="document.deleted">Document archived or deleted</Option>
              </Select>
            </Form.Item>
            
            <Form.Item>
              <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
                <Button onClick={() => setConfigModalVisible(false)}>
                  Cancel
                </Button>
                <Button 
                  type="primary" 
                  htmlType="submit"
                  loading={connecting}
                  icon={<LinkOutlined />}
                >
                  Connect
                </Button>
              </Space>
            </Form.Item>
          </Form>
        </>
      )}
    </Modal>
  );
  
  const renderWebhookModal = () => (
    <Modal
      title="Create Webhook"
      open={webhookModalVisible}
      onCancel={() => setWebhookModalVisible(false)}
      footer={null}
      width={600}
    >
      <Form
        form={webhookForm}
        layout="vertical"
        onFinish={handleCreateWebhook}
      >
        <Form.Item
          name="name"
          label="Webhook Name"
          rules={[{ required: true }]}
        >
          <Input placeholder="e.g., Document Created Notification" />
        </Form.Item>
        
        <Form.Item
          name="url"
          label="Webhook URL"
          rules={[
            { required: true },
            { type: 'url', message: 'Must be a valid URL' }
          ]}
        >
          <Input placeholder="https://your-app.com/webhook" />
        </Form.Item>
        
        <Form.Item
          name="events"
          label="Events"
          rules={[{ required: true, message: 'Select at least one event' }]}
        >
          <Checkbox.Group>
            <Row gutter={[8, 8]}>
              {[
                'document.created',
                'document.updated',
                'document.deleted',
                'document.approved',
                'document.shared',
                'signature.completed',
                'workflow.completed',
                'user.created'
              ].map(event => (
                <Col xs={12} key={event}>
                  <Checkbox value={event}>
                    <Text code style={{ fontSize: 12 }}>{event}</Text>
                  </Checkbox>
                </Col>
              ))}
            </Row>
          </Checkbox.Group>
        </Form.Item>
        
        <Form.Item
          name="secret"
          label="Signing Secret (Optional)"
          extra="Used to verify webhook authenticity"
        >
          <Input.Password placeholder="Enter signing secret" />
        </Form.Item>
        
        <Form.Item>
          <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
            <Button onClick={() => setWebhookModalVisible(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" icon={<PlusOutlined />}>
              Create Webhook
            </Button>
          </Space>
        </Form.Item>
      </Form>
    </Modal>
  );
  
  const renderDetailDrawer = () => {
    if (!selectedIntegration) return null;
    
    const status = getIntegrationStatus(selectedIntegration.id);
    const statusConfig = getStatusConfig(status);
    const connected = status === 'connected';
    const existing = integrations.find(i => i.integration_id === selectedIntegration.id);
    
    return (
      <Drawer
        title={
          <Space>
            <span style={{ color: selectedIntegration.color }}>
              {selectedIntegration.icon}
            </span>
            <span>{selectedIntegration.name}</span>
          </Space>
        }
        open={detailDrawerVisible}
        onClose={() => setDetailDrawerVisible(false)}
        width={600}
        extra={
          <Space>
            {connected ? (
              <>
                <Button 
                  size="small"
                  danger
                  disabled={!mayChange}
                  onClick={() => handleDisconnect(selectedIntegration.id)}
                >
                  Disconnect
                </Button>
              </>
            ) : (
              <Button 
                type="primary"
                size="small"
                disabled={!mayChange}
                onClick={() => {
                  setDetailDrawerVisible(false);
                  handleConnect(selectedIntegration.id);
                }}
              >
                Connect
              </Button>
            )}
          </Space>
        }
      >
        {!mayChange && <Alert type="info" showIcon style={{ marginBottom: 12 }} message="An administrator of your company can change this." />}
        <Descriptions bordered column={1} size="small">
          <Descriptions.Item label="Category">
            <Tag color={INTEGRATION_CATEGORIES[selectedIntegration.category]?.color}>
              {INTEGRATION_CATEGORIES[selectedIntegration.category]?.label}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Description">
            {selectedIntegration.description}
          </Descriptions.Item>
          <Descriptions.Item label="Status">
            <Tag color={statusConfig.color} icon={statusConfig.icon}>
              {statusConfig.label}
            </Tag>
          </Descriptions.Item>
          {connected && (
            <>
              <Descriptions.Item label="Connected At">
                {formatDate(existing?.connected_at)}
              </Descriptions.Item>
              <Descriptions.Item label="Last message">
                {formatDate(existing?.last_sync_at)}
              </Descriptions.Item>
              <Descriptions.Item label="Messages sent">
                {existing?.documents_synced || 0}
              </Descriptions.Item>
            </>
          )}
        </Descriptions>
        
        {connected && (
          <>
            <Divider>Actions</Divider>
            <Space direction="vertical" style={{ width: '100%' }}>
              <Button 
                block 
                icon={<PlayCircleOutlined />}
                onClick={() => handleTestConnection(selectedIntegration.id)}
              >
                Test Connection
              </Button>
              <Button 
                block 
                disabled={!mayChange}
                icon={<SettingOutlined />}
                onClick={() => {
                  setDetailDrawerVisible(false);
                  handleConnect(selectedIntegration.id);
                }}
              >
                Edit Configuration
              </Button>
            </Space>
            
            <Divider>Recent Activity</Divider>
            <Timeline
              items={activity
                .filter(a => a.integration_id === selectedIntegration.id)
                .slice(0, 5)
                .map((item) => ({
                  color: item.status === 'success' ? 'green' : 'red',
                  children: (
                    <div>
                      <div>{item.description}</div>
                      <div style={{ fontSize: 12, color: '#616b78' }}>
                        {formatDate(item.created_at)}
                      </div>
                    </div>
                  )
                }))}
            />
          </>
        )}
      </Drawer>
    );
  };

  // ============================================================
  // MAIN RENDER
  // ============================================================
  
  return (
    <div className="integration-hub" style={{ padding: embedded ? 0 : 24 }}>
      {/* Header */}
      <div className="integration-header" style={{ marginBottom: 16 }}>
        <Row justify="space-between" align="middle">
          <Col>
            <Space>
              <ApiOutlined style={{ fontSize: 24, color: '#4fc3f7' }} />
              <Title level={4} style={{ margin: 0 }}>Integration Hub</Title>
              <Badge status="processing" text="Live" />
            </Space>
          </Col>
          <Col>
            <Space>
              <Button 
                icon={<SettingOutlined />}
                onClick={() => history.push('/settings/connections')}
              >
                All connections
              </Button>
              <Button 
                icon={<ReloadOutlined />} 
                onClick={() => { loadData(); loadLinks(); }}
                loading={loading}
              >
                Refresh
              </Button>
            </Space>
          </Col>
        </Row>
      </div>
      
      {/* Stats */}
      {renderStats()}
      
      {/* Main Tabs */}
      <Tabs 
        activeKey={activeTab} 
        onChange={setActiveTab}
        items={[
          {
            key: 'integrations',
            label: (
              <Space>
                <AppstoreOutlined />
                Integrations
                <Badge 
                  count={connectedCount} 
                  style={{ backgroundColor: '#52c41a' }} 
                />
              </Space>
            ),
            children: renderIntegrationsTab()
          },
          {
            key: 'webhooks',
            label: (
              <Space>
                <ApiOutlined />
                Webhooks
                {webhooks.length > 0 && (
                  <Badge count={webhooks.length} style={{ backgroundColor: '#722ed1' }} />
                )}
              </Space>
            ),
            children: renderWebhooksTab()
          },
          {
            key: 'api_keys',
            label: (
              <Space>
                <KeyOutlined />
                API Keys
              </Space>
            ),
            children: renderApiKeysTab()
          },
          {
            key: 'activity',
            label: (
              <Space>
                <HistoryOutlined />
                Activity
              </Space>
            ),
            children: renderActivityTab()
          }
        ]}
      />
      
      {/* Modals */}
      {renderConfigModal()}
      {renderWebhookModal()}
      <DocLinkDrawer id={linkId} meta={links} load={loadLinks} onClose={() => { setLinkId(null); loadData(); }} />
      {renderDetailDrawer()}
    </div>
  );
};

export default IntegrationHub;