import { createTempDir, cleanupTempDir, createFile } from '../../fixtures/setup';
import { findingsFor } from '../../fixtures/rules';

describe('Shiny security and superseded-API checks', () => {
  let dir: string;
  beforeEach(() => {
    dir = createTempDir();
  });
  afterEach(() => cleanupTempDir(dir));

  const shiny = async (id: string) => (await findingsFor(dir, 'shiny')).filter((f) => f.id === id);

  describe('shiny-no-hardcoded-secrets', () => {
    const id = 'shiny-no-hardcoded-secrets';

    it.each([
      ['an argument', 'con <- connect(host = "db", password = "s3cr3t-prod-pw")\n'],
      ['an assignment', 'db_password <- "hunter2hunter2"\n'],
      ['an API key in any case', 'API_KEY = "abcd1234efgh"\n'],
      ['a token', "github_token <- 'ghp_abcdefgh1234'\n"],
    ])('reports %s set to a string literal', async (_label, code) => {
      createFile(dir, 'server.R', code);
      const f = await shiny(id);
      expect(f).toHaveLength(1);
      expect(f[0].severity).toBe('recommended');
      expect(f[0].category).toBe('security');
      expect(f[0].message).toMatch(/^Consider/);
      expect(f[0].line).toBe(1);
    });

    it('reads app code in R/ too', async () => {
      createFile(dir, 'app.R', 'library(shiny)\n');
      createFile(dir, 'R/db.R', 'x <- 1\nclient_secret <- "abcdefgh1234"\n');
      const f = await shiny(id);
      expect(f[0].file).toContain('db.R');
      expect(f[0].line).toBe(2);
    });

    it.each([
      ['a value read from the environment', 'password <- Sys.getenv("DB_PASSWORD")\n'],
      ['a placeholder', 'password = "changeme"\n'],
      ['the keyword itself', 'password = "password"\n'],
      ['a label with spaces', 'password_text = "Enter your password here"\nsecret = "my secret phrase"\n'],
      ['a name that only starts with the keyword', 'password_col = "password_hash"\n'],
      ['a comparison', 'if (password == "abcd1234") 1\n'],
      ['a comment', '# password = "abcd1234efgh"\n'],
      ['a UI input', 'passwordInput("pw", "Password", placeholder = "Your password")\n'],
    ])('does not report %s', async (_label, code) => {
      createFile(dir, 'server.R', code);
      expect(await shiny(id)).toHaveLength(0);
    });

    it('reports a .Renviron that .gitignore does not list, and accepts one that it lists', async () => {
      createFile(dir, 'app.R', 'library(shiny)\n');
      createFile(dir, '.Renviron', 'DB_PASSWORD=abc\n');
      expect(await shiny(id)).toHaveLength(1);
      createFile(dir, '.gitignore', '.Rhistory\n.Renviron\n');
      expect(await shiny(id)).toHaveLength(0);
    });
  });

  describe('shiny-sql-injection', () => {
    const id = 'shiny-sql-injection';

    it.each([
      ['paste0()', 'rows <- DBI::dbGetQuery(con, paste0("SELECT * FROM t WHERE c = \'", input$c, "\'"))\n'],
      ['sprintf()', 'DBI::dbExecute(con, sprintf("DELETE FROM t WHERE id = %s", input$id))\n'],
      ['glue()', 'DBI::dbSendQuery(con, glue::glue("SELECT * FROM t WHERE id = {input$id}"))\n'],
      ['paste() across lines', 'DBI::dbGetQuery(\n  con,\n  paste("SELECT * FROM t WHERE id =", id)\n)\n'],
    ])('reports a query built with %s', async (_label, code) => {
      createFile(dir, 'server.R', `x <- 1\n${code}`);
      const f = await shiny(id);
      expect(f).toHaveLength(1);
      expect(f[0].severity).toBe('recommended');
      expect(f[0].message).toMatch(/^Consider/);
      expect(f[0].line).toBe(2);
    });

    it.each([
      ['query parameters', 'DBI::dbGetQuery(con, "SELECT * FROM t WHERE id = ?", params = list(input$id))\n'],
      ['glue_sql()', 'DBI::dbGetQuery(con, glue::glue_sql("SELECT * FROM t WHERE id = {input$id}", .con = con))\n'],
      ['constants only', 'DBI::dbGetQuery(con, paste0("SELECT * ", "FROM t"))\n'],
      ['glue() without an interpolation', 'DBI::dbGetQuery(con, glue::glue("SELECT * FROM t"))\n'],
      ['a plain string', 'DBI::dbGetQuery(con, "SELECT count(*) FROM t")\n'],
      ['a comment', '# dbGetQuery(con, paste0("SELECT ", input$x))\n'],
    ])('does not report %s', async (_label, code) => {
      createFile(dir, 'server.R', code);
      expect(await shiny(id)).toHaveLength(0);
    });

    it('is not confused by a closing parenthesis inside a string', async () => {
      createFile(dir, 'server.R', 'DBI::dbGetQuery(con, paste0("SELECT max(a) FROM t WHERE b = ", input$b))\n');
      expect(await shiny(id)).toHaveLength(1);
    });
  });

  describe('shiny-no-eval-input', () => {
    const id = 'shiny-no-eval-input';

    it.each([
      ['eval(parse(text = input$x))', 'eval(parse(text = input$formula))\n'],
      ['parse(text = ) with input[[ ]]', 'e <- parse(text = paste0("x + ", input[["term"]]))\n'],
    ])('reports %s', async (_label, code) => {
      createFile(dir, 'server.R', `output$o <- renderPrint({\n  ${code}})\n`);
      const f = await shiny(id);
      expect(f).toHaveLength(1);
      expect(f[0].line).toBe(2);
    });

    it.each([
      ['a constant', 'eval(parse(text = "1 + 1"))\n'],
      ['an unrelated variable', 'eval(parse(text = code_from_config))\n'],
      ['a switch on the input', 'fn <- switch(input$summary, mean = mean, median = median)\n'],
      ['a comment', '# eval(parse(text = input$x))\n'],
    ])('does not report %s', async (_label, code) => {
      createFile(dir, 'server.R', code);
      expect(await shiny(id)).toHaveLength(0);
    });
  });

  describe('shiny-no-source-upload', () => {
    const id = 'shiny-no-source-upload';

    it.each([
      ['source()', 'source(input$script$datapath)\n'],
      ['sys.source()', 'sys.source(input$f$datapath, envir = new.env())\n'],
      ['rmarkdown::render()', 'rmarkdown::render(input$doc$datapath, output_file = "x.html")\n'],
      ['quarto_render()', 'quarto::quarto_render(input$doc$datapath)\n'],
    ])('reports %s on an uploaded file', async (_label, code) => {
      createFile(dir, 'server.R', code);
      const f = await shiny(id);
      expect(f).toHaveLength(1);
      expect(f[0].message).toContain('$datapath');
    });

    it.each([
      ['reading an upload as data', 'df <- read.csv(input$data$datapath)\n'],
      ['sourcing a fixed file', 'source("helpers.R")\n'],
      ['a render function of Shiny', 'output$p <- renderPlot(plot(1))\n'],
      ['a comment', '# source(input$f$datapath)\n'],
    ])('does not report %s', async (_label, code) => {
      createFile(dir, 'server.R', code);
      expect(await shiny(id)).toHaveLength(0);
    });
  });

  describe('shiny-module-server', () => {
    const id = 'shiny-module-server';

    it('reports callModule() with its line', async () => {
      createFile(dir, 'server.R', 'server <- function(input, output, session) {\n  callModule(counterServer, "c1")\n}\n');
      const f = await shiny(id);
      expect(f).toHaveLength(1);
      expect(f[0].line).toBe(2);
      expect(f[0].message).toContain('superseded');
    });

    it.each([
      ['moduleServer()', 'counterServer <- function(id) moduleServer(id, function(input, output, session) {})\n'],
      ['a function that only ends in callModule', 'mycallModule(x)\n'],
      ['a comment', '# callModule(counterServer, "c1")\n'],
    ])('does not report %s', async (_label, code) => {
      createFile(dir, 'server.R', code);
      expect(await shiny(id)).toHaveLength(0);
    });
  });

  describe('shinytest-superseded-load-app-env', () => {
    const id = 'shinytest-superseded-load-app-env';
    const check = async (workflow: 'shinytest' | 'shiny') =>
      (await findingsFor(dir, workflow)).filter((f) => f.id === id);

    it('reports load_app_env() under tests/', async () => {
      createFile(dir, 'app.R', 'library(shiny)\n');
      createFile(dir, 'tests/testthat/setup-shinytest2.R', 'shinytest2::load_app_env()\n');
      const f = await check('shinytest');
      expect(f).toHaveLength(1);
      expect(f[0].message).toContain('load_app_support()');
      expect(f[0].file).toContain('setup-shinytest2.R');
    });

    it('also reports it in a project checked as a Shiny app', async () => {
      createFile(dir, 'app.R', 'library(shiny)\n');
      createFile(dir, 'tests/testthat/setup.R', 'load_app_env()\n');
      expect(await check('shiny')).toHaveLength(1);
    });

    it.each([
      ['load_app_support()', 'shinytest2::load_app_support()\n'],
      ['a comment', '# load_app_env()\n'],
      ['a string', 'x <- "load_app_env()"\n'],
    ])('does not report %s', async (_label, code) => {
      createFile(dir, 'app.R', 'library(shiny)\n');
      createFile(dir, 'tests/testthat/setup.R', code);
      expect(await check('shinytest')).toHaveLength(0);
    });

    it('does not look outside tests/', async () => {
      createFile(dir, 'app.R', 'library(shiny)\n');
      createFile(dir, 'R/helper.R', 'load_app_env()\n');
      expect(await check('shinytest')).toHaveLength(0);
    });
  });
});
