import request from "supertest";
import app from "../../src/app";

// Static files only: no DB needed.
describe("Demo frontend (/app)", () => {
  it("serves the page", async () => {
    const res = await request(app).get("/app/");
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/text\/html/);
    expect(res.text).toContain("<title>Movie Reviews API demo</title>");
  });

  it("redirects /app to /app/ so relative asset paths resolve", async () => {
    const res = await request(app).get("/app");
    expect(res.status).toBe(301);
    expect(res.headers.location).toBe("/app/");
  });

  it("serves the script and stylesheet", async () => {
    const js = await request(app).get("/app/app.js");
    expect(js.status).toBe(200);
    expect(js.headers["content-type"]).toMatch(/javascript/);
    const css = await request(app).get("/app/style.css");
    expect(css.status).toBe(200);
    expect(css.headers["content-type"]).toMatch(/text\/css/);
  });

  it("never renders API data with innerHTML (XSS guard)", async () => {
    const js = await request(app).get("/app/app.js");
    expect(js.text).not.toMatch(/\.innerHTML\s*=/);
  });

  it("keeps the hello route at /", async () => {
    const res = await request(app).get("/");
    expect(res.text).toMatch(/Hello, World!/);
  });
});
