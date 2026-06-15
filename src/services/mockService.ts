import { material, project } from '@alilc/lowcode-engine';
import { filterPackages } from '@alilc/lowcode-plugin-inject'
import { Message, Dialog } from '@alifd/next';
import { IPublicTypeProjectSchema, IPublicEnumTransformStage } from '@alilc/lowcode-types';
import DefaultPageSchema from './defaultPageSchema.json';
import DefaultI18nSchema from './defaultI18nSchema.json';
import extractComponentsJSON from './metaJsonExtract';

const generateProjectSchema = (pageSchema: any, i18nSchema: any): IPublicTypeProjectSchema => {
  return {
    componentsTree: [pageSchema],
    componentsMap: material.componentsMap as any,
    version: '1.0.0',
    i18n: i18nSchema,
  };
}


export const saveSchema = async (scenarioName: string = 'unknown',userName: string ) => {
  // console.log('？？？？？？？？？？saveSchema', scenarioName,userName);
  setProjectSchemaToLocalStorage(scenarioName,userName);
  await setPackagesToLocalStorage(scenarioName);
  Message.success('成功保存到本地');
};

export const resetSchema = async (scenarioName: string = 'unknown') => {
  try {
    await new Promise<void>((resolve, reject) => {
      Dialog.confirm({
        content: '确定要重置吗？您所有的修改都将消失！',
        onOk: () => {
          resolve();
        },
        onCancel: () => {
          reject()
        },
      })
    })
  } catch(err) {
    return;
  }
  const defaultSchema = generateProjectSchema(DefaultPageSchema, DefaultI18nSchema);

  project.importSchema(defaultSchema as any);
  project.simulatorHost?.rerender();

  setProjectSchemaToLocalStorage(scenarioName,'admin');
  await setPackagesToLocalStorage(scenarioName);
  Message.success('成功重置页面');
}

const getLSName = (scenarioName: string, ns: string = 'projectSchema') => `${scenarioName}:${ns}`;



export const getProjectSchemaFromLocalStorage = async (scenarioName: string,userName: string) => {
  if (!scenarioName) {
    console.error('scenarioName is required!');
    return;
  }
  
  const requestData = {
    username: userName,
    projectId: scenarioName
  };

  try {
    const response = await fetch('http://localhost:3009/api/get-project', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestData)
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('成功获取数据:', data);
    
    if (data.data !== null) {
      const localValue = data.data;
      console.log('项目 JSON 数据:', localValue);
      return localValue;  // 正确返回获取到的数据
    } else {
      console.log('未找到指定的项目。');
      return undefined;
    }
  } catch (error) {
    console.error('请求失败:', error);
    return undefined;
  }
}
const setProjectSchemaToLocalStorage = (scenarioName: string,userName: string ) => {
  if (!scenarioName) {
    console.error('scenarioName is required!');
    return;
  }

  const metaJSON = JSON.stringify(project.exportSchema(IPublicEnumTransformStage.Save));
  // console.log('⭐️-----setProjectSchemaToLocalStorage\n\n', metaJSON);
  const extractJSON = extractComponentsJSON(JSON.parse(metaJSON));
  console.log("\n\n提取后的结果UI数据绑定关系⭐️⭐️⭐️⭐️=====================\n\n", JSON.stringify(extractJSON));
  window.localStorage.setItem(
    getLSName(scenarioName),
    JSON.stringify(project.exportSchema(IPublicEnumTransformStage.Save))
  );
  fetch('http://localhost:3009/api/setProject', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      projectId: scenarioName,
      username: userName || 'admin',
      jsonData: project.exportSchema(IPublicEnumTransformStage.Save)
    })
  }).then(res => res.json()).then(res => {
    console.log('save success', res);
  }).catch(err => {
    console.error('save error', err);
  })
}

const setPackagesToLocalStorage = async (scenarioName: string) => {
  if (!scenarioName) {
    console.error('scenarioName is required!');
    return;
  }
  const packages = await filterPackages(material.getAssets().packages);
  window.localStorage.setItem(
    getLSName(scenarioName, 'packages'),
    JSON.stringify(packages),
  );
}

export const getPackagesFromLocalStorage = (scenarioName: string) => {
  if (!scenarioName) {
    console.error('scenarioName is required!');
    return;
  }
  return JSON.parse(window.localStorage.getItem(getLSName(scenarioName, 'packages')) || '{}');
}

export const getProjectSchema = async (scenarioName: string = 'unknown',userName:string) : Promise<IPublicTypeProjectSchema> => {
  const pageSchema = await getPageSchema(scenarioName,userName);
  return generateProjectSchema(pageSchema, DefaultI18nSchema);
};

export const getPageSchema = async (scenarioName: string = 'unknown',userName: string = 'admin') => {
  // console.log(getProjectSchemaFromLocalStorage(scenarioName),'.........................')
  const projectSchema = await getProjectSchemaFromLocalStorage(scenarioName,userName);
  const pageSchema = projectSchema?.componentsTree?.[0];
  if (pageSchema) {
    return pageSchema;
  }
  console.log(pageSchema,'pageschema..............')
  return DefaultPageSchema;
};

export const getPreviewLocale = (scenarioName: string) => {
  const key = getLSName(scenarioName, 'previewLocale');
  return window.localStorage.getItem(key) || 'zh-CN';
}

export const setPreviewLocale = (scenarioName: string, locale: string) => {
  const key = getLSName(scenarioName, 'previewLocale');
  window.localStorage.setItem(key, locale || 'zh-CN');
  window.location.reload();
}
