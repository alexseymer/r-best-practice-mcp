import { Practice } from '../../types/practice.js';

export const shinyPractices: Practice[] = [
  {
    id: 'shiny-separation',
    title: 'Separate UI and server logic',
    workflow: 'shiny',
    category: 'structure',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Use ui.R/server.R or modular app.R with clear sections',
    details:
      'A single long app.R that mixes layout, reactive logic and helper functions is hard to read, review and test. Keep the UI and server in clearly separated objects or files, and move helpers into R/. The automated check is a size heuristic on app.R only: it flags an app.R of more than 200 lines that defines both ui and server (an assignment to ui and server at the start of a line, comments ignored) when the project has no R/ directory, no ui.R or server.R file and no source() call. Since Shiny 1.5.0 the files in R/ are loaded automatically (loadSupport), so a plain source() call for them is not needed.',
    badExample: `# app.R (400+ lines)
library(shiny)

ui <- fluidPage(
  # ...150 lines of layout...
)

server <- function(input, output, session) {
  # ...250 lines of reactives, outputs and helper functions...
}

shinyApp(ui, server)`,
    goodExample: `myapp/
  app.R          # library(shiny); shinyApp(ui, server)
  R/
    ui.R         # ui <- fluidPage(...)
    server.R     # server <- function(input, output, session) {...}
    helpers.R    # plain functions, no reactivity
    mod_plot.R   # module UI + server

# Files in R/ are sourced automatically by shiny::runApp() (Shiny >= 1.5).`,
    tags: ['structure', 'maintainability'],
    references: [
      'https://mastering-shiny.org/scaling-functions.html',
      'https://shiny.posit.co/r/articles/build/app-formats/',
    ],
  },
  {
    id: 'shiny-reactive',
    title: 'Use reactive() appropriately',
    workflow: 'shiny',
    category: 'performance',
    severity: 'important',
    enforcement: 'guidance',
    description: 'Wrap computed values in reactive() to avoid recalculation',
    details:
      'A reactive() expression caches its value and is recomputed only when its inputs change, so an expensive step shared by several outputs runs once. Without it, each output repeats the same computation. Use reactive() for values you compute and use elsewhere, and keep side effects out of it. This is guidance only and is not checked automatically.',
    badExample: `server <- function(input, output, session) {
  output$table <- renderTable({
    head(read.csv(input$path) |> subset(year == input$year))
  })
  output$plot <- renderPlot({
    d <- read.csv(input$path) |> subset(year == input$year)
    plot(d$x, d$y)
  })
}`,
    goodExample: `server <- function(input, output, session) {
  data <- reactive({
    req(input$path)
    read.csv(input$path) |> subset(year == input$year)
  })

  output$table <- renderTable(head(data()))
  output$plot <- renderPlot({
    plot(data()$x, data()$y)
  })
}`,
    tags: ['reactive', 'performance', 'caching'],
    references: [
      'https://mastering-shiny.org/basic-reactivity.html',
      'https://shiny.posit.co/r/reference/shiny/latest/reactive.html',
    ],
  },
  {
    id: 'shiny-observe',
    title: 'Use observe() for side effects',
    workflow: 'shiny',
    category: 'structure',
    severity: 'recommended',
    enforcement: 'guidance',
    description: 'Use observe() or observeEvent() for actions without return value',
    details:
      'Observers exist for side effects such as updating inputs, writing files or showing notifications, while reactive() is for values you use elsewhere. Prefer observeEvent() so the code runs only when a specific trigger changes, and never rely on the return value of an observer. This is guidance only and is not checked automatically.',
    badExample: `server <- function(input, output, session) {
  # A reactive() used only for its side effect: it never runs
  # unless something else reads it
  save_log <- reactive({
    writeLines(input$note, "log.txt")
  })
}`,
    goodExample: `server <- function(input, output, session) {
  observeEvent(input$save, {
    writeLines(input$note, "log.txt")
    showNotification("Note saved")
  })

  observeEvent(input$reset, {
    updateTextInput(session, "note", value = "")
  })
}`,
    tags: ['reactive', 'side-effects'],
    references: [
      'https://shiny.posit.co/r/reference/shiny/latest/observeevent.html',
      'https://mastering-shiny.org/reactivity-objects.html',
    ],
  },
  {
    id: 'shiny-validation',
    title: 'Validate user inputs',
    workflow: 'shiny',
    category: 'structure',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Check input validity before processing',
    details:
      'Inputs are empty or invalid at startup and whenever users make mistakes, which otherwise surfaces as cryptic R errors in the UI. Use req() to wait for required values, validate()/need() for friendly messages, or shinyvalidate/shinyFeedback for field-level checks. A shinyvalidate InputValidator shows no message until iv$enable() is called. The automated check is a keyword heuristic: it flags apps whose source (app.R, ui.R, server.R, global.R and R/*.R, comments ignored) reads input$ or input[[ but nowhere contains req(, validate( (or a validate_*() helper), need(, shinyFeedback, or an InputValidator together with a call to $enable(. It does not check that the validation covers every input.',
    badExample: `server <- function(input, output, session) {
  output$hist <- renderPlot({
    hist(rnorm(input$n), main = input$title)
  })
}`,
    goodExample: `server <- function(input, output, session) {
  output$hist <- renderPlot({
    req(input$n)
    validate(need(input$n > 0, "Please choose a positive sample size"))
    hist(rnorm(input$n), main = input$title)
  })
}`,
    tags: ['validation', 'error-handling'],
    references: [
      'https://shiny.posit.co/r/reference/shiny/latest/req.html',
      'https://shiny.posit.co/r/reference/shiny/latest/validate.html',
      'https://rstudio.github.io/shinyvalidate/',
    ],
  },
  {
    id: 'shiny-modules',
    title: 'Use modules for complex apps',
    workflow: 'shiny',
    category: 'structure',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Break large apps into reusable modules with moduleServer()',
    details:
      'Modules give a piece of an app its own namespace so IDs cannot collide, and let you reuse and test it in isolation. Write a UI function taking an id and a server function using moduleServer() (Shiny >= 1.5.0). The older callModule() is superseded by moduleServer() (recommended since Shiny 1.5.0); it still works and is still maintained, and the check still accepts it. The automated check is a size heuristic: it flags apps whose Shiny source (app.R, ui.R, server.R, global.R and R/*.R, including subdirectories; comments count towards the lines) has more than 300 lines in total and whose code, with comments removed, contains neither moduleServer( nor callModule(. It does not check that modules are used well.',
    badExample: `# One server function with repeated, hand-prefixed ids
server <- function(input, output, session) {
  output$sales_plot <- renderPlot(plot(sales_data(input$sales_region)))
  output$costs_plot <- renderPlot(plot(costs_data(input$costs_region)))
  # ...hundreds more lines of near-identical blocks...
}`,
    goodExample: `regionPlotUI <- function(id) {
  ns <- NS(id)
  tagList(selectInput(ns("region"), "Region", c("EU", "US")), plotOutput(ns("plot")))
}

regionPlotServer <- function(id, get_data) {
  moduleServer(id, function(input, output, session) {
    output$plot <- renderPlot(plot(get_data(input$region)))
  })
}

# in server: regionPlotServer("sales", sales_data)`,
    tags: ['modules', 'reusability'],
    references: [
      'https://mastering-shiny.org/scaling-modules.html',
      'https://shiny.posit.co/r/articles/improve/modules/',
    ],
  },
  {
    id: 'shiny-feedback',
    title: 'Provide user feedback and status',
    workflow: 'shiny',
    category: 'structure',
    severity: 'recommended',
    enforcement: 'guidance',
    description: 'Show loading indicators, messages, and error notifications',
    details:
      'Users cannot tell a slow computation from a broken app unless the UI says what is happening. Show progress for long tasks with withProgress(), confirm actions with showNotification(), and report failures with a readable message instead of a raw error. This is guidance only and is not checked automatically.',
    badExample: `server <- function(input, output, session) {
  observeEvent(input$run, {
    result <- run_slow_model(input$params)  # UI looks frozen
    saveRDS(result, "result.rds")
  })
}`,
    goodExample: `server <- function(input, output, session) {
  observeEvent(input$run, {
    result <- withProgress(message = "Fitting model", {
      run_slow_model(input$params)
    })
    saveRDS(result, "result.rds")
    showNotification("Model saved", type = "message")
  })
}`,
    tags: ['ux', 'feedback'],
    references: [
      'https://mastering-shiny.org/action-feedback.html',
      'https://shiny.posit.co/r/reference/shiny/latest/withprogress.html',
    ],
  },
  {
    id: 'shiny-readme',
    title: 'Include README with usage instructions',
    workflow: 'shiny',
    category: 'documentation',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Document how to run the app and use its features',
    details:
      'A README tells new users and deployers what the app does, which packages it needs and how to start it. Include the purpose, install steps, the run command and any required data or environment variables. The automated check only verifies that README.md exists in the project root (README.Rmd or a README in a subdirectory does not count); it does not read the content. Engineering Production-Grade Shiny Apps lists a README among the documentation of a Shiny project.',
    badExample: `myapp/
  app.R
  data/
    survey.csv`,
    goodExample: `myapp/
  README.md      # purpose, install.packages(...) line, shiny::runApp(), data notes
  app.R
  data/
    survey.csv

# README.md
# Survey explorer
Run locally: shiny::runApp("myapp")`,
    tags: ['documentation', 'readme'],
    references: ['https://engineering-shiny.org/structuring-project.html'],
  },
  {
    id: 'shiny-structure',
    title: 'Use a standard Shiny app layout',
    workflow: 'shiny',
    category: 'structure',
    severity: 'important',
    enforcement: 'automated',
    description: 'Provide app.R, or both ui.R and server.R, in the app directory',
    details:
      'Shiny and hosting platforms such as shinyapps.io and Posit Connect recognise an app by app.R or by the pair ui.R and server.R. Without them runApp() and deployment cannot find the app. The automated check reports a project that has neither app.R nor both ui.R and server.R in its root. A golem app is exempt: it is an R package built from R/app_ui.R and R/app_server.R (or with inst/golem-config.yml) and needs no root app.R.',
    badExample: `myapp/
  my_dashboard.R
  helpers.R
  README.md`,
    goodExample: `myapp/
  app.R          # ends with shinyApp(ui, server)
  R/
    helpers.R
  README.md

# or the two-file layout
myapp/
  ui.R
  server.R`,
    tags: ['shiny', 'structure'],
    references: [
      'https://shiny.posit.co/r/articles/build/app-formats/',
      'https://mastering-shiny.org/basic-app.html',
    ],
  },
  {
    id: 'shiny-no-hardcoded-secrets',
    title: 'Keep credentials out of the app code',
    workflow: 'shiny',
    category: 'security',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Read passwords, tokens and API keys from the environment, not from string literals in the source',
    details:
      'Passwords, tokens and API keys in the source end up in version control and in every copy of the app. Read them at run time with Sys.getenv(), the config package or keyring, and keep local values in an .Renviron that is not committed. This is a heuristic: it scans app.R, ui.R, server.R, global.R and R/*.R (comments ignored) for a name that ends in password, passwd, pwd, secret, token or api_key (any case) that is set with <- or = to a string literal of at least four characters. Placeholders such as changeme or your_key, and values with spaces (labels and messages), are skipped. It also reports a project that has a .Renviron that .gitignore does not list. It cannot see a secret that is built or read from a file that is committed.',
    badExample: `# server.R
con <- DBI::dbConnect(RPostgres::Postgres(),
  host = "db.example.org",
  password = "s3cr3t-prod-pw")`,
    goodExample: `# server.R
con <- DBI::dbConnect(RPostgres::Postgres(),
  host = Sys.getenv("DB_HOST"),
  password = Sys.getenv("DB_PASSWORD"))

# .Renviron (listed in .gitignore, not committed)
# DB_PASSWORD=...`,
    tags: ['security', 'secrets', 'shiny'],
    references: ['https://mastering-shiny.org/scaling-security.html'],
  },
  {
    id: 'shiny-sql-injection',
    title: 'Do not build SQL queries with paste(), sprintf() or glue()',
    workflow: 'shiny',
    category: 'security',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Pass user values to the database as query parameters, not by pasting them into the SQL text',
    details:
      'A query built by pasting user input into the SQL text lets a user change the query (SQL injection). Pass values as parameters (DBI::dbGetQuery(con, "... WHERE id = ?", params = list(id))) or build the query with glue::glue_sql(), which quotes values. This is a heuristic: it looks at the arguments of dbGetQuery(), dbExecute(), dbSendQuery(), dbSendStatement() and dbSendUpdate() in app.R, ui.R, server.R, global.R and R/*.R (comments ignored) and reports a call whose arguments contain paste(), paste0(), sprintf() or glue() with something other than string literals inside. A query built in a variable first and passed on is not seen.',
    badExample: `# server.R
rows <- DBI::dbGetQuery(con,
  paste0("SELECT * FROM orders WHERE customer = '", input$customer, "'"))`,
    goodExample: `# server.R
rows <- DBI::dbGetQuery(con,
  "SELECT * FROM orders WHERE customer = ?",
  params = list(input$customer))`,
    tags: ['security', 'sql', 'database'],
    references: ['https://mastering-shiny.org/scaling-security.html'],
  },
  {
    id: 'shiny-no-eval-input',
    title: 'Never evaluate user input as code',
    workflow: 'shiny',
    category: 'security',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Do not pass input$... to parse() and eval(): the user could run any R code on the server',
    details:
      'Text from an input that is turned into code with parse() and run with eval() lets a user run any R code on the server. Map the input to a fixed set of allowed choices, for example with switch(), or validate it against an allow-list before you use it. This is a heuristic: it reports a parse(text = ...) or eval(parse(...)) call in app.R, ui.R, server.R, global.R or R/*.R (comments ignored) whose arguments contain input$ or input[[. A value that reaches parse() through another variable is not seen.',
    badExample: `# server.R
output$result <- renderPrint({
  eval(parse(text = input$formula))
})`,
    goodExample: `# server.R
output$result <- renderPrint({
  fn <- switch(input$summary, mean = mean, median = median)
  fn(data()$value)
})`,
    tags: ['security', 'eval', 'input'],
    references: ['https://mastering-shiny.org/scaling-security.html'],
  },
  {
    id: 'shiny-no-source-upload',
    title: 'Do not run an uploaded file with source() or render()',
    workflow: 'shiny',
    category: 'security',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Read an uploaded file as data. Never pass its $datapath to source(), sys.source(), render() or quarto_render()',
    details:
      'A file a user uploads is chosen by the user. Running it with source() or rendering it executes the code in it on the server. Read uploads as data (for example read.csv() or readRDS() for formats you trust) and never as code. This is a heuristic: it reports a call to source(), sys.source(), render() or quarto_render() in app.R, ui.R, server.R, global.R or R/*.R (comments ignored) whose arguments contain $datapath, the path Shiny gives to an uploaded file. A path that reaches source() through another variable is not seen.',
    badExample: `# server.R
observeEvent(input$script, {
  source(input$script$datapath)
})`,
    goodExample: `# server.R
observeEvent(input$data, {
  df <- read.csv(input$data$datapath)
})`,
    tags: ['security', 'upload', 'source'],
    references: ['https://mastering-shiny.org/scaling-security.html'],
  },
  {
    id: 'shiny-module-server',
    title: 'Write module servers with moduleServer()',
    workflow: 'shiny',
    category: 'structure',
    severity: 'recommended',
    enforcement: 'automated',
    description: 'Prefer moduleServer() to callModule(): it is the current way and it works with testServer()',
    details:
      'Since Shiny 1.5.0 the recommended way to write a module server is moduleServer(). callModule() still works and is still maintained, but it is superseded. moduleServer() keeps the module in one function with its id, and it lets you test the module with testServer(). The automated check reports the first callModule( call in app.R, ui.R, server.R, global.R or R/*.R (comments ignored). It complements shiny-modules, which asks for modules at all and still accepts callModule().',
    badExample: `# server.R
server <- function(input, output, session) {
  callModule(counterServer, "counter1")
}`,
    goodExample: `# R/counter.R
counterServer <- function(id) {
  moduleServer(id, function(input, output, session) {
    # ...
  })
}

# server.R
server <- function(input, output, session) {
  counterServer("counter1")
}`,
    tags: ['modules', 'shiny'],
    references: [
      'https://shiny.posit.co/r/reference/shiny/latest/callmodule.html',
      'https://mastering-shiny.org/scaling-modules.html',
    ],
  },
];
