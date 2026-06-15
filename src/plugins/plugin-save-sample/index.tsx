import { IPublicModelPluginContext } from '@alilc/lowcode-types';
import { Button, Dialog } from '@alifd/next';
import {
  saveSchema,
  resetSchema,
} from '../../services/mockService';

import JSONPanelButton from './json-panel';

// 保存功能示例
const SaveSamplePlugin = (ctx: IPublicModelPluginContext) => {
  return {
    async init() {
      const { skeleton, hotkey, config } = ctx;
      console.log('skeleton.....', skeleton);
      // console.log(config,'config')
      // const username1 = config.get('userName');
      const scenarioName = config.get('scenarioName');
      const username = config.get('scenarioDisplayName');
      // console.log(username,'username...')
  
      skeleton.add({
        name: 'saveSample',
        area: 'topArea',
        type: 'Widget',
        props: {
          align: 'right',
        },
        content: (
          <Button
            onClick={
              () => {
                // console.log("调用保存接口。。。。")
                saveSchema(scenarioName,username);
              }
            }
          >
            快速保存
          </Button>
        ),
      });

      // 新增：带 Dialog 确认的保存按钮
      skeleton.add({
        name: 'saveWithDialog',
        area: 'topArea',
        type: 'Widget',
        props: {
          align: 'right',
        },
        // 关键点：渲染我们定义的包含状态的组件
        content: (
          <JSONPanelButton 
            scenarioName={scenarioName} 
            username={username} 
          />
        ),
      });

      skeleton.add({
        name: 'resetSchema',
        area: 'topArea',
        type: 'Widget',
        props: {
          align: 'right',
        },
        content: (
          <Button onClick={() => resetSchema(scenarioName)}>
            重置页面
          </Button>
        ),
      });
      hotkey.bind('command+s', (e) => {
        e.preventDefault();
        saveSchema(scenarioName,username);
      });
    },
  };
}
SaveSamplePlugin.pluginName = 'SaveSamplePlugin';
SaveSamplePlugin.meta = {
  dependencies: ['EditorInitPlugin'],
};
export default SaveSamplePlugin;