import { IPublicTypeProjectSchema, IPublicEnumTransformStage } from '@alilc/lowcode-types';
import { project } from '@alilc/lowcode-engine';
import Prism from 'prismjs';
import 'prismjs/components/prism-json'; // 加载 json 语言包
import 'prismjs/themes/prism-okaidia.css'; // 加载主题样式

import { Button, Dialog, Message, Icon } from '@alifd/next';
import {
  saveSchema,
//   resetSchema,
} from '../../services/mockService';
import extractComponentsJSON from '../../services/metaJsonExtract';

import { useState, useEffect, useCallback } from 'react'; // 引入 useState
import './style.less';

// --- JSON 格式化 + 高亮 + 复制组件 ---
const JsonPreview = ({ data }: { data: any }) => {
  const [html, setHtml] = useState<string>('');

  // 处理高亮逻辑
  useEffect(() => {
    if (!data) {
      setHtml('');
      return;
    }

    try {
      // 1. 格式化
      const jsonString = JSON.stringify(data, null, 2);
      // 2. 高亮
      const highlighted = Prism.highlight(
        jsonString,
        Prism.languages.json,
        'json'
      );
      setHtml(highlighted);
    } catch (e) {
      setHtml('<span style="color:red">JSON 格式化失败</span>');
      console.error(e);
    }
  }, [data]);

  

  if (!data) return <div>暂无数据</div>;

  return (
    <div style={{ position: 'relative' }}>
      {/* 代码显示区域 */}
      <pre
        className="language-json"
        style={{
          backgroundColor: '#272822',
          padding: '15px',
          paddingTop: '35px', // 给右上角按钮留出空间
          borderRadius: '6px',
          overflow: 'auto',
          fontSize: '13px',
          lineHeight: '1.5',
          margin: 0,
          fontFamily: 'Consolas, Monaco, "Andale Mono", monospace',
          whiteSpace: 'pre',
          wordWrap: 'normal',
          color: '#f8f8f2',
        }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
};

// 1. 创建一个内部组件来处理 Dialog 的状态和渲染
const JSONPanelButton = ({ 
  scenarioName, 
  username 
}: { 
  scenarioName: string; 
  username: string; 
}) => {

  const [visible, setVisible] = useState(false);
  const [jsonData, setJsonData] = useState<any>(null);
  const [copying, setCopying] = useState(false); // 复制中的状态


  useEffect(()=>{
      const metaJSON = JSON.stringify(project.exportSchema(IPublicEnumTransformStage.Save));
        // console.log('？？？？？？？？？⭐️-----setProjectSchemaToLocalStorage\n\n', metaJSON);
      const extractJSON = extractComponentsJSON(JSON.parse(metaJSON));
      console.log(' UI卡片数据绑定关系：：：：：：：\n', extractJSON);
      setJsonData(extractJSON);
  }, [visible])

  const handleOpen = () => {
    setVisible(true);
  };

  const handleClose = () => {
    setVisible(false);
  };

  const handleConfirm = async () => {
    console.log("确认保存。。。。");
    await saveSchema(scenarioName, username);
    handleClose(); // 保存成功后关闭弹窗
  };

  // 处理复制逻辑
  const handleCopy = useCallback(async () => {
    if (!jsonData) return;

    setCopying(true);
    try {
      // 重新生成一份纯净的格式化字符串用于复制（不带有 HTML 标签）
      const jsonString = JSON.stringify(jsonData, null, 2);
      
      // 使用 Clipboard API
      await navigator.clipboard.writeText(jsonString);
      
      // 成功提示
      Message.success('JSON 已复制到剪贴板！');
    } catch (err) {
      console.error('复制失败:', err);
      Message.error('复制失败，请手动选择复制');
    } finally {
      // 延迟一下恢复按钮状态，让用户看到变化
      setTimeout(() => setCopying(false), 1000);
    }
  }, [jsonData]);

  console.log('====jsonData......', jsonData);

  return (
    <>
      <Button onClick={handleOpen}>保存并确认</Button>
      <Dialog
        visible={visible}
        onOk={handleConfirm}
        onCancel={handleClose}
        onClose={handleClose}
        title="卡片数据绑定关系"
        footerAlign="center"
      >
        <div className="json-wrapper">
          <p style={{ marginBottom: '10px', fontWeight: 'bold' }}>
            即将保存以下 Schema 结构（只读预览）：
          </p>
          {/* 复制按钮：绝对定位在右上角 */}
          <Button
            className="btn-copy"
            size="small"
            type="normal"
            onClick={handleCopy}
            disabled={copying || !jsonData}
          >
            {copying ? (
              <span>复制中...</span>
            ) : (
              <span>
                <Icon type="copy" size="xs" /> 复制JSON
              </span>
            )}
          </Button>
          {/* 3. 使用格式化组件渲染 */}
          <JsonPreview data={jsonData} />
        </div>
      </Dialog>
    </>
  );
};

export default JSONPanelButton;