import cloneDeep from "lodash/cloneDeep";

import {
  COMMAND_URI,
  type OnedriveConfig,
  type RemotelySavePluginSettings,
  type SettingsExportType,
  type UriParams,
} from "./baseTypes";

const shrinkOnedriveSettings = (
  onedriveConfig: OnedriveConfig
): OnedriveConfig => {
  const config = cloneDeep(onedriveConfig);
  config.accessToken = "x";
  config.accessTokenExpiresInSeconds = 1;
  config.accessTokenExpiresAtTime = 1;
  return config;
};

export const exportSettingsUri = (
  settings: RemotelySavePluginSettings,
  currentVaultName: string,
  pluginVersion: string,
  exportFields: SettingsExportType
) => {
  let settings2: Partial<RemotelySavePluginSettings> = {};

  if (exportFields === "all") {
    settings2 = cloneDeep(settings);
    if (settings.onedrive !== undefined) {
      settings2.onedrive = shrinkOnedriveSettings(settings.onedrive);
    }
    if (settings.webdav !== undefined) {
      settings2.webdav = cloneDeep(settings.webdav);
    }
  } else if (exportFields === "basic_and_advanced") {
    settings2 = cloneDeep(settings);
    delete settings2.onedrive;
    delete settings2.webdav;
  } else if (exportFields === "onedrive") {
    settings2 = { onedrive: shrinkOnedriveSettings(settings.onedrive) };
  } else if (exportFields === "webdav") {
    settings2 = { webdav: cloneDeep(settings.webdav) };
  }

  delete settings2.vaultRandomID;
  const data = encodeURIComponent(JSON.stringify(settings2));
  const vault = encodeURIComponent(currentVaultName);
  const version = encodeURIComponent(pluginVersion);
  const rawUri = `obsidian://${COMMAND_URI}?func=settings&version=${version}&vault=${vault}&data=${data}`;
  return {
    rawUri,
  };
};

export interface ProcessImportSettingsResultType {
  status: "error" | "ok";
  message: string;
  result?: Partial<RemotelySavePluginSettings>;
}

/**
 * Directly parse an exported obsidian://remotely-save?... URI string.
 */
export const parseUriByHand = (input: string) => {
  const trimmed = input.trim();
  if (!trimmed.startsWith(`obsidian://${COMMAND_URI}?`)) {
    throw Error("not valid string");
  }

  const parsedUrl = new URL(trimmed);
  const output = Object.fromEntries(parsedUrl.searchParams);
  if (output.func !== "settings") {
    throw Error("not valid string");
  }
  return output;
};

export const importSettingsUri = (
  inputParams: any,
  currentVaultName: string
): ProcessImportSettingsResultType => {
  const params = inputParams as UriParams;
  if (
    params === undefined ||
    params === null ||
    params.func !== "settings" ||
    params.data === undefined ||
    params.data === ""
  ) {
    return {
      status: "error",
      message: `the uri is not for exporting/importing settings: ${JSON.stringify(
        inputParams
      )}`,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(params.data);
  } catch (e) {
    return {
      status: "error",
      message: `errors while parsing settings: ${JSON.stringify(inputParams)}`,
    };
  }

  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      status: "error",
      message: `errors while parsing settings: expected object`,
    };
  }

  const settings = cloneDeep(parsed) as Partial<RemotelySavePluginSettings>;
  delete settings.vaultRandomID;

  // Preserve the source vault's remote directory when importing into a differently named vault
  if (
    typeof params.vault === "string" &&
    params.vault.trim() !== "" &&
    params.vault !== currentVaultName
  ) {
    if (
      settings.onedrive !== undefined &&
      (!settings.onedrive.remoteBaseDir ||
        settings.onedrive.remoteBaseDir.trim() === "")
    ) {
      settings.onedrive.remoteBaseDir = params.vault;
    }
    if (
      settings.webdav !== undefined &&
      (!settings.webdav.remoteBaseDir ||
        settings.webdav.remoteBaseDir.trim() === "")
    ) {
      settings.webdav.remoteBaseDir = params.vault;
    }
  }

  return {
    status: "ok",
    message: "ok",
    result: settings,
  };
};

export const mergeImportedSettings = (
  currentSettings: RemotelySavePluginSettings,
  imported: Partial<RemotelySavePluginSettings>
): RemotelySavePluginSettings => {
  const next = cloneDeep(currentSettings);
  const incoming = cloneDeep(imported);
  delete incoming.vaultRandomID;

  const incomingOnedrive = incoming.onedrive;
  const incomingWebdav = incoming.webdav;
  delete incoming.onedrive;
  delete incoming.webdav;

  Object.assign(next, incoming);

  if (incomingOnedrive !== undefined) {
    next.onedrive = Object.assign({}, next.onedrive, incomingOnedrive);
  }
  if (incomingWebdav !== undefined) {
    next.webdav = Object.assign({}, next.webdav, incomingWebdav);
  }

  return next;
};
