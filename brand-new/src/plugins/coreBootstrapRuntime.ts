import type { RuntimeBootstrapController } from '../background/bootstrapController';
import type { RuntimePlugin } from '../shared/types';

export function createCoreBootstrapRuntimePlugin(controller: RuntimeBootstrapController): RuntimePlugin {
  return {
    meta: {
      id: 'core-bootstrap-runtime',
      title: 'Core Bootstrap Runtime',
      category: 'core'
    },
    state: {
      enabled: true,
      health: 'healthy'
    },
    async init() {
      return;
    },
    async execute(command) {
      if (command === 'GET_STATUS') {
        return controller.getStatus();
      }

      if (command === 'REBOOT_RUNTIME') {
        const result = await controller.runBootstrap('plugin-command:REBOOT_RUNTIME');
        return {
          ok: true,
          ...result,
          status: controller.getStatus()
        };
      }

      throw new Error(`Unsupported command for core-bootstrap-runtime: ${command}`);
    }
  };
}
