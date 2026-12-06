import { strict as assert } from "assert";
import type { RemotelySavePluginSettings } from "../src/baseTypes";
import {
  exportSettingsUri,
  importSettingsUri,
  mergeImportedSettings,
  parseUriByHand,
} from "../src/importExport";

const makeSampleSettings = (): RemotelySavePluginSettings => ({
  serviceType: "onedrive",
  password: "my-secret-password",
  encryptionMethod: "rclone-base64",
  concurrency: 3,
  protectModifyPercentage: 50,
  syncDirection: "bidirectional",
  agreeToUseSyncV3: true,
  vaultRandomID: "desktop-random-id",
  onedrive: {
    accessToken: "very-long-access-token",
    clientID: "client-id-123",
    authority: "https://login.microsoftonline.com/consumers/",
    refreshToken: "refresh-token-xyz",
    accessTokenExpiresInSeconds: 3600,
    accessTokenExpiresAtTime: 9999999999999,
    deltaLink: "",
    username: "user@example.com",
    remoteBaseDir: "",
    emptyFile: "skip",
    kind: "onedrive",
  },
  webdav: {
    address: "https://dav.example.com",
    username: "davuser",
    password: "davpassword",
    authType: "basic",
    depth: "manual_1",
    remoteBaseDir: "",
    manualRecursive: true,
  },
});

describe("importExport URI settings", () => {
  it("exports all settings, shrinks onedrive accessToken, strips vaultRandomID, and round-trips", () => {
    const sample = makeSampleSettings();
    const { rawUri } = exportSettingsUri(
      sample,
      "Obsidian Vault",
      "0.5.25-slim.3",
      "all"
    );

    assert.ok(rawUri.includes("obsidian://remotely-save?func=settings&"));
    const params = parseUriByHand(`  ${rawUri}  `);
    const imported = importSettingsUri(params, "Obsidian Vault");

    assert.equal(imported.status, "ok");
    assert.equal(imported.result?.vaultRandomID, undefined);
    assert.equal(imported.result?.password, "my-secret-password");
    assert.equal(imported.result?.encryptionMethod, "rclone-base64");
    assert.equal(imported.result?.onedrive?.refreshToken, "refresh-token-xyz");
    assert.equal(imported.result?.onedrive?.accessToken, "x");
    assert.equal(imported.result?.onedrive?.remoteBaseDir, "");
  });

  it("auto-fills remoteBaseDir with source vault name when importing into a differently named vault", () => {
    const sample = makeSampleSettings();
    const { rawUri } = exportSettingsUri(
      sample,
      "Obsidian Vault",
      "0.5.25-slim.3",
      "all"
    );
    const params = parseUriByHand(rawUri);
    const imported = importSettingsUri(params, "Phone Notes");

    assert.equal(imported.status, "ok");
    assert.equal(imported.result?.onedrive?.remoteBaseDir, "Obsidian Vault");
    assert.equal(imported.result?.webdav?.remoteBaseDir, "Obsidian Vault");
  });

  it("supports partial exports (basic_and_advanced / onedrive / webdav) and merges safely", () => {
    const sample = makeSampleSettings();
    const basicUri = exportSettingsUri(
      sample,
      "Obsidian Vault",
      "0.5.25-slim.3",
      "basic_and_advanced"
    ).rawUri;
    const basicImported = importSettingsUri(
      parseUriByHand(basicUri),
      "Obsidian Vault"
    );
    assert.equal(basicImported.status, "ok");
    assert.equal(basicImported.result?.onedrive, undefined);
    assert.equal(basicImported.result?.webdav, undefined);

    const onedriveUri = exportSettingsUri(
      sample,
      "Obsidian Vault",
      "0.5.25-slim.3",
      "onedrive"
    ).rawUri;
    const onedriveImported = importSettingsUri(
      parseUriByHand(onedriveUri),
      "Obsidian Vault"
    );
    assert.equal(onedriveImported.status, "ok");
    assert.equal(
      onedriveImported.result?.onedrive?.refreshToken,
      "refresh-token-xyz"
    );

    const target = makeSampleSettings();
    target.vaultRandomID = "mobile-random-id";
    target.password = "old-pass";
    target.onedrive.refreshToken = "old-refresh";

    const merged = mergeImportedSettings(target, onedriveImported.result!);
    assert.equal(merged.vaultRandomID, "mobile-random-id");
    assert.equal(merged.password, "old-pass");
    assert.equal(merged.onedrive.refreshToken, "refresh-token-xyz");
  });

  it("rejects invalid URIs", () => {
    assert.throws(() => parseUriByHand("https://example.com"));
    assert.throws(() =>
      parseUriByHand("obsidian://remotely-save?func=other&data={}")
    );
    const bad = importSettingsUri(
      { func: "settings", data: "not-json" },
      "Obsidian Vault"
    );
    assert.equal(bad.status, "error");
  });
});
