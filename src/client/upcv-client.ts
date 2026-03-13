import axios, { type AxiosInstance, type AxiosError } from "axios";

export class UPCVClient {
  private http: AxiosInstance;

  constructor(baseUrl: string, apiKey: string) {
    this.http = axios.create({
      baseURL: baseUrl,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      timeout: 30000,
    });
  }

  async get<T = unknown>(path: string, params?: Record<string, unknown>): Promise<T> {
    try {
      const res = await this.http.get<T>(path, { params });
      return res.data;
    } catch (error) {
      throw this.handleError(error as AxiosError);
    }
  }

  async post<T = unknown>(path: string, data?: Record<string, unknown>): Promise<T> {
    try {
      const res = await this.http.post<T>(path, data);
      return res.data;
    } catch (error) {
      throw this.handleError(error as AxiosError);
    }
  }

  async patch<T = unknown>(path: string, data?: Record<string, unknown>): Promise<T> {
    try {
      const res = await this.http.patch<T>(path, data);
      return res.data;
    } catch (error) {
      throw this.handleError(error as AxiosError);
    }
  }

  async delete<T = unknown>(path: string): Promise<T> {
    try {
      const res = await this.http.delete<T>(path);
      return res.data;
    } catch (error) {
      throw this.handleError(error as AxiosError);
    }
  }

  private handleError(error: AxiosError): Error {
    const status = error.response?.status;
    const responseData = error.response?.data as Record<string, unknown> | undefined;

    switch (status) {
      case 400: {
        const errors = responseData?.errors as Array<{ path: string[]; message: string }> | undefined;
        if (errors?.length) {
          const details = errors
            .map((e) => `  - ${e.path.join(".")}: ${e.message}`)
            .join("\n");
          return new Error(`数据格式校验失败:\n${details}`);
        }
        const message = responseData?.message ?? "请求参数错误";
        return new Error(`请求失败: ${message}`);
      }
      case 401:
        return new Error("API Token 无效或已过期，请在 clawjob.upcv.tech 重新获取");
      case 402:
        return new Error("积分不足，无法调用 API。请访问 clawjob.upcv.tech 获取更多积分");
      case 403:
        return new Error("权限不足，请检查账户权限或升级会员");
      case 404:
        return new Error("请求的资源不存在");
      case 429:
        return new Error("请求过于频繁，请稍后再试");
      default:
        return new Error(`请求失败 (${status ?? "NETWORK_ERROR"}): ${error.message}`);
    }
  }
}
