export function validateIdentityConfiguration(
  args: string[],
  environment: Readonly<Record<string, string | undefined>>,
): {
  expectedDatabase: "heliumdb";
  childEnvironment: Record<string, string>;
};
