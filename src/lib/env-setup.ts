export const isDeployedEnvironment = () => process.env.VERCEL === "1";

export const getEnvVarSetupMessage = (variableName: string) =>
  isDeployedEnvironment()
    ? `Add ${variableName} to your Vercel project environment variables to enable this feature.`
    : `Add ${variableName} to .env.local to enable this feature.`;
