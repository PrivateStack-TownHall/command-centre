import type { AxiosInstance } from "axios";

import createApiClient from "../axios";
import { configureUpstreamBffUrl, fetchUpstreamGet } from "../upstream-client";

jest.mock("../axios");

const mockedCreateClient = createApiClient as jest.MockedFunction<typeof createApiClient>;

describe("fetchUpstreamGet", () => {
  afterEach(() => {
    configureUpstreamBffUrl("");
    jest.clearAllMocks();
  });

  it("routes through BFF /upstream/:appId/... when BFF URL and appId are set", async () => {
    configureUpstreamBffUrl("http://localhost:3000/");
    const get = jest.fn().mockResolvedValue({ data: { success: true, data: [] } });
    mockedCreateClient.mockReturnValue({ get } as unknown as AxiosInstance);

    await fetchUpstreamGet("https://kings-brew.onrender.com", "/coffees", {
      appId: "kings-brew",
      params: { page: 1 },
    });

    expect(mockedCreateClient).toHaveBeenCalledWith("http://localhost:3000");
    expect(get).toHaveBeenCalledWith("/upstream/kings-brew/coffees", {
      params: { page: 1 },
    });
  });

  it("falls back directly to directBaseUrl when BFF is offline (no HTTP response)", async () => {
    configureUpstreamBffUrl("http://localhost:3000");
    const bffGet = jest.fn().mockRejectedValue(new Error("connect ECONNREFUSED"));
    const directGet = jest.fn().mockResolvedValue({ data: { success: true, data: [1] } });

    mockedCreateClient.mockImplementation((url) =>
      url === "http://localhost:3000"
        ? ({ get: bffGet } as unknown as AxiosInstance)
        : ({ get: directGet } as unknown as AxiosInstance),
    );

    const res = await fetchUpstreamGet("https://kings-brew.onrender.com", "/coffees", {
      appId: "kings-brew",
    });

    expect(res.data).toEqual({ success: true, data: [1] });
    expect(directGet).toHaveBeenCalledWith("/coffees", { params: undefined });
  });
});
