// extractComponentsJSON.js

/**
 * 判断是否为 JSExpression / JSFunction，如果是则返回其 value
 */
function tryUnwrapJSExpression(obj) {
  if (!obj || typeof obj !== 'object') return null;

  if (obj.type === 'JSExpression' && 'value' in obj) {
    return obj.value;
  }

  if (obj.type === 'JSFunction' && 'value' in obj) {
    return obj.value;
  }

  return null;
}

/**
 * 通用深度递归提取函数
 */
function extractValue(value) {
  const unwrapped = tryUnwrapJSExpression(value);
  if (unwrapped !== null) return unwrapped;

  // 数组
  if (Array.isArray(value)) {
    return value.map((item) => extractValue(item));
  }

  // 对象
  if (value && typeof value === 'object') {
    const out = {};
    for (const key of Object.keys(value)) {
      // 忽略内部 setter，如 _unsafe_xxx
      if (key.startsWith('_')) continue;
      out[key] = extractValue(value[key]);
    }
    return out;
  }

  // 原始类型
  return value;
}

/**
 * 遍历 componentsTree
 */
function traverse(tree, result) {
  if (!Array.isArray(tree)) return;

  for (const node of tree) {
    if (!node) continue;

    const { componentName, id, props, children } = node;

    // 跳过 Page，只抓 CardGreet / 等其他真实业务组件
    if (componentName && componentName !== 'Page') {
      const extractedProps = props ? extractValue(props) : {};

      // 如果同名组件重复，可以改成 push 到数组，现在默认覆盖
      result[componentName] = {
        id,
        ...extractedProps
      };
    }

    // 递归
    if (Array.isArray(children) && children.length > 0) {
      traverse(children, result);
    }
  }
}

function findFirstBusinessComponent(tree) {
  if (!Array.isArray(tree)) return null;

  for (const node of tree) {
    if (!node) continue;
    if (node.componentName && node.componentName !== 'Page') {
      return node;
    }
    const nested = findFirstBusinessComponent(node.children);
    if (nested) return nested;
  }

  return null;
}

function toTemplateBinding(value) {
  if (typeof value !== 'string') return value;
  if (value.startsWith('{{') && value.endsWith('}}')) return value;
  if (!value.startsWith('this.state.')) return value;
  return `{{${value.replace(/^this\.state\./, '')}}}`;
}

function buildArrayMapping(list) {
  if (!Array.isArray(list) || list.length === 0) return list;

  const firstItem = list[0];
  if (!firstItem || typeof firstItem !== 'object') return list;

  const firstExpr = Object.values(firstItem).find(
    (item) => typeof item === 'string' && item.startsWith('this.state.')
  );
  if (!firstExpr) return list;

  const match = firstExpr.match(/^this\.state\.(.+?)\[\d+\]\.(.+)$/);
  if (!match) return list;

  const mappingAttr = `{{${match[1]}}}`;
  const mappingItem = {};
  const mapArrayItemValue = (value) => {
    if (typeof value === 'string') {
      const fieldMatch = value.match(/^this\.state\..+?\[\d+\]\.(.+)$/);
      return fieldMatch ? `{{${fieldMatch[1]}}}` : toTemplateBinding(value);
    }

    if (Array.isArray(value)) {
      return value.map((item) => mapArrayItemValue(item));
    }

    if (value && typeof value === 'object') {
      const out = {};
      for (const nestedKey of Object.keys(value)) {
        out[nestedKey] = mapArrayItemValue(value[nestedKey]);
      }
      return out;
    }

    return value;
  };

  for (const key of Object.keys(firstItem)) {
    mappingItem[key] = mapArrayItemValue(firstItem[key]);
  }

  return {
    __bindType__: 'array',
    __mappingAttr__: mappingAttr,
    __mappingItem__: mappingItem
  };
}

function transformDynamicValue(value) {
  if (typeof value === 'string') return toTemplateBinding(value);

  if (Array.isArray(value)) {
    const mapped = buildArrayMapping(value);
    if (mapped !== value) return mapped;
    return value.map((item) => transformDynamicValue(item));
  }

  if (value && typeof value === 'object') {
    const out = {};
    for (const key of Object.keys(value)) {
      out[key] = transformDynamicValue(value[key]);
    }
    return out;
  }

  return value;
}

function buildCardOutput(node) {
  if (!node) return {};

  const extractedProps = node.props ? extractValue(node.props) : {};
  const pageData = extractedProps.pageData || extractedProps || {};
  const dynamicFields = {};

  for (const key of Object.keys(pageData)) {
    if (key === 'id') continue;
    dynamicFields[key] = transformDynamicValue(pageData[key]);
  }

  return {
    cardBindId: `${pageData.id || extractedProps.pageId || node.componentName || node.id ||'card'}`,
    cardBindData : {
      ...dynamicFields
    }
    // cardStyle: pageData.cardStyle || extractedProps.cardStyle || '',
  };
}

/**
 * 主函数：输入整个大 JSON，输出精简组件属性 JSON
 */
function extractComponentsJSON(bigJson) {
  if (!bigJson || !bigJson.componentsTree) {
    throw new Error('Invalid input JSON: missing componentsTree');
  }

  const firstComponent = findFirstBusinessComponent(bigJson.componentsTree);
  if (!firstComponent) return {};

  return buildCardOutput(firstComponent);
}

export default extractComponentsJSON;
