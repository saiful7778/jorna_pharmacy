import pino from "pino";
import PinoPretty from "pino-pretty";

export type LogLevel = pino.Level;
export type ConfigurableLogLevel = LogLevel | "silent";

export interface LoggerConfig {
  logLevel: ConfigurableLogLevel;
  serviceName: string;
  isDev: boolean;
}

export type LoggerType = pino.Logger<never, boolean>;
export type LoggerDestination = pino.DestinationStream;

const prettyOptions = {
  singleLine: true,
  colorize: true,
  translateTime: "SYS:standard",
  ignore: "pid,hostname",
};

const pretty = PinoPretty.prettyFactory(prettyOptions);

export function logger(config: LoggerConfig, destination?: LoggerDestination) {
  const options: pino.LoggerOptions = {
    level: config.logLevel,
    base: { service: config.serviceName },
    timestamp: pino.stdTimeFunctions.isoTime,
    redact: {
      paths: [
        "req.headers.authorization",
        "req.headers.cookie",
        "req.body.password",
        "req.body.token",
        `res.headers["set-cookie"]`,
        "user.token",
      ],
      censor: "[REDACTED]",
    },
    serializers: {
      err: pino.stdSerializers.err,
    },
    browser: {
      serialize: true,
      write(log) {
        const entry = { service: config.serviceName, ...log };
        console.log(
          config.isDev ? pretty(entry).trimEnd() : JSON.stringify(entry)
        );
      },
    },
  };

  if (destination) return pino(options, destination);

  return pino(options, config.isDev ? PinoPretty(prettyOptions) : undefined);
}
