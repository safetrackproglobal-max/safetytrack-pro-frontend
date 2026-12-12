// src/components/documents/AIClassification.jsx

import React, { useState, useEffect } from 'react';
import {
  Card, Row, Col, Button, Space, Input, Select, Tag, Modal,
  Progress, Statistic, List, Badge, Tooltip, Alert, Divider,
  Typography, Collapse, Spin, Empty, message, Tabs, Table,
  Switch, Radio, Slider, Checkbox, Form, Upload
} from 'antd';
import {
  RobotOutlined,
  ThunderboltOutlined,
  TagsOutlined,
  FileTextOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ReloadOutlined,
  SaveOutlined,
  ClearOutlined,
  BarChartOutlined,
  PieChartOutlined,
  LineChartOutlined,
  CloudUploadOutlined,
  InboxOutlined,
  FilterOutlined,
  SearchOutlined,
  PlusOutlined,
  DeleteOutlined,
  EditOutlined,
  EyeOutlined
} from '@ant-design/icons';
import documentService from '../../services/documentService';
import './AIClassification.css';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;
const { TabPane } = Tabs;
const { Panel } = Collapse;
const { TextArea } = Input;
const { Dragger } = Upload;

// ============================================================
// CONSTANTS
// ============================================================

const CONFIDENCE_COLORS = {
  high: '#52c41a',
  medium: '#faad14',
  low: '#f5222d'
};

const DOCUMENT_TYPES = [
  { value: 'hse_report', label: 'HSE Report', icon: '🛡️' },
  { value: 'environmental_report', label: 'Environmental Report', icon: '🌿' },
  { value: 'incident_report', label: 'Incident Report', icon: '🚨' },
  { value: 'policy', label: 'Policy', icon: '📋' },
  { value: 'procedure', label: 'Procedure', icon: '📝' },
  { value: 'permit', label: 'Permit', icon: '📄' },
  { value: 'training_material', label: 'Training Material', icon: '📚' },
  { value: 'quality_document', label: 'Quality Document', icon: '✅' },
  { value: 'compliance_document', label: 'Compliance Document', icon: '🔒' },
  { value: 'technical_document', label: 'Technical Document', icon: '⚙️' }
];

// ============================================================
// MAIN COMPONENT
// ============================================================

const AIClassification = ({ 
  content, 
  title, 
  onApply,
  onClose,
  documentId = null,
  embedded = false,
  documents = []
}) => {
  // ============================================================
  // STATE
  // ============================================================
  
  const [loading, setLoading] = useState(false);
  const [classification, setClassification] = useState(null);
  const [suggestedTags, setSuggestedTags] = useState([]);
  const [selectedType, setSelectedType] = useState(null);
  const [selectedTags, setSelectedTags] = useState([]);
  const [confidence, setConfidence] = useState(0);
  const [summary, setSummary] = useState('');
  const [alternatives, setAlternatives] = useState([]);
  const [showAllTags, setShowAllTags] = useState(false);
  const [autoApply, setAutoApply] = useState(false);
  const [pickedId, setPickedId] = useState(documentId);
  const [pasted, setPasted] = useState('');
  const picked = (documents || []).find((d) => String(d.id) === String(pickedId));
  
  // ============================================================
  // CLASSIFICATION
  // ============================================================
  
  const classifyDocument = async () => {
    const useTitle = title || picked?.title || '';
    const useContent = content || pasted || [picked?.description, (picked?.tags || []).join?.(' '), picked?.document_type, picked?.category].filter(Boolean).join('\n');
    if (!useContent && !useTitle) {
      message.warning('Pick a document or paste some text to classify');
      return;
    }
    
    setLoading(true);
    try {
      const result = await documentService.classifyDocument({
        content: useContent || '',
        title: useTitle
      });
      
      if (result.success) {
        const data = result.classification;
        setClassification(data);
        setSelectedType(data.suggested_type);
        setSuggestedTags(data.suggested_tags || []);
        setSelectedTags(data.suggested_tags || []);
        setConfidence(data.confidence || 0);
        setSummary(data.summary || '');
        setAlternatives(data.alternatives || []);
        
        // Auto-apply if confidence is high and autoApply is on
        if (autoApply && data.confidence > 70) {
          applyClassification(data.suggested_type, data.suggested_tags);
        }
        
        message.success('Document classified successfully');
      }
      
    } catch (error) {
      console.error('Classification failed:', error);
      message.error('Failed to classify document');
    } finally {
      setLoading(false);
    }
  };
  
  const applyClassification = async (type, tags) => {
    const targetId = documentId || pickedId;
    if (targetId) {
      try {
        await documentService.updateDocument(targetId, { document_type: type, tags: tags || selectedTags });
      } catch (e) {
        message.error(e?.response?.data?.error || 'Could not save the classification to this document');
        return;
      }
    }
    if (onApply) {
      onApply({
        document_type: type,
        tags: tags || selectedTags,
        classification: classification
      });
      message.success('Classification applied');
    }
  };
  
  const handleApply = () => {
    applyClassification(selectedType, selectedTags);
  };
  
  const getConfidenceLevel = (score) => {
    if (score >= 70) return { level: 'High', color: '#52c41a' };
    if (score >= 40) return { level: 'Medium', color: '#faad14' };
    return { level: 'Low', color: '#f5222d' };
  };
  
  // ============================================================
  // EFFECTS
  // ============================================================
  
  useEffect(() => {
    if (content || title) {
      classifyDocument();
    }
  }, []);
  
  // ============================================================
  // RENDER FUNCTIONS
  // ============================================================
  
  // Render Classification Result
  const renderClassificationResult = () => (
    <Card className="classification-result">
      <Row gutter={[16, 16]}>
        <Col span={24}>
          <Alert
            message="Classification suggestion"
            description={
              <div>
                <p>Suggested from keywords in the title and text{picked ? ` of "${picked.title}"` : ''}.</p>
                <div style={{ marginTop: 8 }}>
                  <Space>
                    <Tag color="blue">Confidence: {confidence}%</Tag>
                    <Tag color={getConfidenceLevel(confidence).color}>
                      {getConfidenceLevel(confidence).level} Confidence
                    </Tag>
                  </Space>
                </div>
              </div>
            }
            type="info"
            showIcon
          />
        </Col>
      </Row>

      <Divider />

      <Row gutter={[16, 16]}>
        <Col span={24}>
          <div style={{ 
            padding: 16, 
            background: '#f6f9ff', 
            borderRadius: 8,
            border: '1px solid #d6e4ff'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <RobotOutlined style={{ fontSize: 24, color: '#1890ff' }} />
              <div>
                <div style={{ fontWeight: 500, fontSize: 16 }}>
                  Suggested Type: {classification?.suggested_label || 'Unknown'}
                </div>
                <div style={{ fontSize: 12, color: '#8c8c8c' }}>
                  {classification?.suggested_type || 'General Document'}
                </div>
              </div>
              <div style={{ marginLeft: 'auto' }}>
                <Progress 
                  type="circle" 
                  percent={confidence} 
                  width={60}
                  strokeColor={getConfidenceLevel(confidence).color}
                  format={(p) => `${p}%`}
                />
              </div>
            </div>
          </div>
        </Col>
      </Row>

      {alternatives.length > 0 && (
        <>
          <Divider>Alternative Classifications</Divider>
          <Row gutter={[16, 16]}>
            {alternatives.map((alt, idx) => (
              <Col span={12} key={idx}>
                <Card 
                  size="small"
                  hoverable
                  onClick={() => setSelectedType(alt.type)}
                  style={{ 
                    cursor: 'pointer',
                    border: selectedType === alt.type ? '2px solid #1890ff' : '1px solid #f0f0f0'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontWeight: 500 }}>{alt.label}</div>
                      <div style={{ fontSize: 12, color: '#8c8c8c' }}>{alt.type}</div>
                    </div>
                    <Tag color={alt.confidence > 50 ? 'green' : 'orange'}>
                      {alt.confidence}%
                    </Tag>
                  </div>
                </Card>
              </Col>
            ))}
          </Row>
        </>
      )}

      {suggestedTags.length > 0 && (
        <>
          <Divider>Suggested Tags</Divider>
          <div>
            <Space wrap>
              {suggestedTags.map(tag => (
                <Tag 
                  key={tag} 
                  color={selectedTags.includes(tag) ? 'blue' : 'default'}
                  style={{ 
                    cursor: 'pointer',
                    padding: '4px 12px',
                    fontSize: 13
                  }}
                  onClick={() => {
                    if (selectedTags.includes(tag)) {
                      setSelectedTags(selectedTags.filter(t => t !== tag));
                    } else {
                      setSelectedTags([...selectedTags, tag]);
                    }
                  }}
                >
                  {selectedTags.includes(tag) && '✓ '}
                  {tag}
                </Tag>
              ))}
            </Space>
            <div style={{ marginTop: 8 }}>
              <Button 
                type="link" 
                size="small"
                onClick={() => setShowAllTags(!showAllTags)}
              >
                {showAllTags ? 'Show Less' : 'Show More Tags'}
              </Button>
            </div>
          </div>
        </>
      )}

      {summary && (
        <>
          <Divider>Document Summary</Divider>
          <Paragraph>{summary}</Paragraph>
        </>
      )}

      <Divider />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Space>
          <Button 
            icon={<ReloadOutlined />} 
            onClick={classifyDocument}
            loading={loading}
          >
            Re-analyze
          </Button>
          <Button 
            icon={<ClearOutlined />} 
            onClick={() => {
              setSelectedType(null);
              setSelectedTags([]);
              message.info('Selection cleared');
            }}
          >
            Clear Selection
          </Button>
        </Space>
        <Space>
          <Switch
            checked={autoApply}
            onChange={setAutoApply}
            checkedChildren="Auto Apply"
            unCheckedChildren="Manual"
          />
          <Button 
            type="primary" 
            onClick={handleApply}
            disabled={!selectedType}
            icon={<SaveOutlined />}
          >
            Apply Classification
          </Button>
          {onClose && (
            <Button onClick={onClose}>Close</Button>
          )}
        </Space>
      </div>
    </Card>
  );
  
  // Render Training Mode
  
  // ============================================================
  // MAIN RENDER
  // ============================================================
  
  if (loading && !classification) {
    return (
      <div style={{ textAlign: 'center', padding: '40px' }}>
        <Spin size="large" />
        <div style={{ marginTop: 16 }}>Analyzing document with AI...</div>
        <div style={{ fontSize: 12, color: '#8c8c8c', marginTop: 8 }}>
          This may take a few seconds
        </div>
      </div>
    );
  }
  
  return (
    <div className="ai-classification" style={{ padding: embedded ? '0' : '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Space>
          <RobotOutlined style={{ fontSize: 24, color: '#4fc3f7' }} />
          <Title level={4} style={{ margin: 0 }}>Document classification</Title>
          
        </Space>
      </div>

      <Card size="small" style={{ marginBottom: 16 }}>
        <Text type="secondary">Suggests a document type and tags from keyword rules over the title and text. Check the suggestion before you apply it.</Text>
        <Row gutter={[12, 12]} style={{ marginTop: 12 }}>
          <Col xs={24} md={10}>
            <Select showSearch allowClear style={{ width: '100%' }} placeholder="Pick a document" value={pickedId || undefined}
              optionFilterProp="label" onChange={(v) => { setPickedId(v || null); setClassification(null); }}
              options={(documents || []).map((d) => ({ value: d.id, label: d.title || `Document ${d.id}` }))} />
          </Col>
          <Col xs={24} md={10}>
            <TextArea rows={1} autoSize={{ minRows: 1, maxRows: 6 }} value={pasted} onChange={(e) => setPasted(e.target.value)}
              placeholder="...or paste text to classify" maxLength={20000} />
          </Col>
          <Col xs={24} md={4}>
            <Button type="primary" block icon={<ThunderboltOutlined />} loading={loading} onClick={classifyDocument}
              disabled={!pickedId && !pasted.trim() && !content && !title}>Classify</Button>
          </Col>
        </Row>
      </Card>

      {classification ? renderClassificationResult() : (
        <Empty description="Pick a document or paste text, then click Classify." />
      )}
    </div>
  );
};

export default AIClassification;