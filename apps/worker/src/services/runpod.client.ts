import { request } from 'undici';

import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

const RUNPOD_API = 'https://rest.runpod.io/v1';

export type PodStatus = 'CREATED' | 'RUNNING' | 'EXITED' | 'TERMINATED' | 'FAILED';

export interface CreatePodInput {
  name: string;
  imageName: string;
  gpuTypeIds: string[];
  containerDiskInGb?: number;
  volumeInGb?: number;
  env?: Record<string, string>;
  dockerArgs?: string;
}

export interface PodInfo {
  id: string;
  status: PodStatus;
  costPerHr?: number;
  machineId?: string;
}

export class RunPodClient {
  private readonly apiKey: string;

  constructor() {
    this.apiKey = env.RUNPOD_API_KEY;
  }

  private headers(): Record<string, string> {
    return {
      authorization: `Bearer ${this.apiKey}`,
      'content-type': 'application/json',
    };
  }

  async createPod(input: CreatePodInput): Promise<PodInfo> {
    const { statusCode, body } = await request(`${RUNPOD_API}/pods`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(input),
    });
    const text = await body.text();
    if (statusCode >= 400) {
      logger.error({ statusCode, text, input }, 'runpod createPod failed');
      throw new Error(`runpod createPod ${statusCode}: ${text}`);
    }
    return JSON.parse(text) as PodInfo;
  }

  async getPod(podId: string): Promise<PodInfo> {
    const { statusCode, body } = await request(`${RUNPOD_API}/pods/${podId}`, {
      headers: this.headers(),
    });
    const text = await body.text();
    if (statusCode >= 400) throw new Error(`runpod getPod ${statusCode}: ${text}`);
    return JSON.parse(text) as PodInfo;
  }

  async terminatePod(podId: string): Promise<void> {
    const { statusCode, body } = await request(`${RUNPOD_API}/pods/${podId}`, {
      method: 'DELETE',
      headers: this.headers(),
    });
    if (statusCode >= 400) {
      const text = await body.text();
      logger.error({ statusCode, text, podId }, 'runpod terminatePod failed');
      throw new Error(`runpod terminatePod ${statusCode}: ${text}`);
    }
  }

  async waitForPodReady(
    podId: string,
    opts: { timeoutMs?: number; pollMs?: number } = {},
  ): Promise<PodInfo> {
    const timeoutMs = opts.timeoutMs ?? 5 * 60_000;
    const pollMs = opts.pollMs ?? 5_000;
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const pod = await this.getPod(podId);
      if (pod.status === 'RUNNING') return pod;
      if (pod.status === 'FAILED' || pod.status === 'EXITED') {
        throw new Error(`pod ${podId} ended unexpectedly with status ${pod.status}`);
      }
      await sleep(pollMs);
    }
    throw new Error(`pod ${podId} did not become ready in ${timeoutMs}ms`);
  }

  /**
   * Poll the pod until it reaches a terminal status (EXITED / FAILED /
   * TERMINATED). Returns the final pod info. Throws if the pod stays
   * non-terminal past the timeout.
   */
  async waitForPodExit(
    podId: string,
    opts: { timeoutMs?: number; pollMs?: number } = {},
  ): Promise<PodInfo> {
    const timeoutMs = opts.timeoutMs ?? 90 * 60_000;
    const pollMs = opts.pollMs ?? 15_000;
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const pod = await this.getPod(podId);
      if (
        pod.status === 'EXITED' ||
        pod.status === 'FAILED' ||
        pod.status === 'TERMINATED'
      ) {
        return pod;
      }
      await sleep(pollMs);
    }
    throw new Error(`pod ${podId} did not exit in ${timeoutMs}ms`);
  }
}

export const runpod = new RunPodClient();

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
