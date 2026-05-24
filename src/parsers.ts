export interface Destination {
  label: string;
  specifier: string;
}

export function parseSchemes(output: string): string[] {
  const lines = output.split(/\r?\n/);
  const schemes: string[] = [];
  let inSchemes = false;

  for (const line of lines) {
    if (/^\s*Schemes:\s*$/.test(line)) {
      inSchemes = true;
      continue;
    }
    if (!inSchemes) {
      continue;
    }
    const trimmed = line.trim();
    if (!trimmed) {
      if (schemes.length > 0) {
        break;
      }
      continue;
    }
    if (/^[A-Za-z].*:$/.test(trimmed)) {
      break;
    }
    schemes.push(trimmed);
  }

  return schemes;
}

export function parseDestinations(output: string): Destination[] {
  return output
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith("{") && line.includes("platform:iOS Simulator"))
    .map((line) => {
      const id = matchField(line, "id");
      const os = matchField(line, "OS");
      const name = matchField(line, "name");
      if (!id || !name) {
        return undefined;
      }
      return {
        label: `${name}${os ? ` (iOS ${os})` : ""}`,
        specifier: `platform=iOS Simulator,id=${id}`
      };
    })
    .filter((destination): destination is Destination => destination !== undefined);
}

function matchField(line: string, field: string): string | undefined {
  const match = new RegExp(`${field}:([^,}]+)`).exec(line);
  return match?.[1]?.trim();
}
