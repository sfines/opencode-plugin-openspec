import { Plugin } from "@opencode/plugin";
import { applyOpenSpecAgents } from "./agents";
import { isOpenSpecProject } from "./utils/detection";

export default Plugin.define({
  id: "openspec",
  async setup(ctx) {
    if (!isOpenSpecProject(ctx.location.directory)) {
      return;
    }

    await ctx.agent.transform(applyOpenSpecAgents);
  },
});
