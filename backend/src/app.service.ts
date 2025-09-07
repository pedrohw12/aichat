/* eslint-disable @typescript-eslint/ban-ts-comment */
// src/ai-chat/ai-chat.service.ts
import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { ChatAnthropic } from '@langchain/anthropic';
import { SqlDatabase } from 'langchain/sql_db';
import { BufferMemory } from 'langchain/memory';
import { DataSource } from 'typeorm';
import { SqlToolkit } from 'langchain/agents/toolkits/sql';
import { createSqlAgent } from 'langchain/agents/toolkits/sql';
import { AgentExecutor } from 'langchain/agents';

@Injectable()
export class AiChatService {
  private agentExecutor!: AgentExecutor;
  private sessions: Map<string, BufferMemory> = new Map();
  private llm!: ChatAnthropic;
  private sqlDb!: SqlDatabase;

  constructor(@InjectDataSource() private dataSource: DataSource) {
    this.initializeAgent();
  }

  private async initializeAgent() {
    // Initialize Anthropic LLM with a more capable model
    this.llm = new ChatAnthropic({
      modelName: 'claude-sonnet-4-20250514', // Using Sonnet for better reasoning
      temperature: 0,
      anthropicApiKey: process.env.ANTHROPIC_API_KEY,
      maxTokens: 4096,
    });

    // Create SQL Database connection for LangChain
    this.sqlDb = await SqlDatabase.fromDataSourceParams({
      appDataSource: this.dataSource,
      includesTables: undefined, // Include all tables
      ignoreTables: [], // Don't ignore any tables
      sampleRowsInTableInfo: 3, // Include sample rows in table info
    });

    // Log available tables for debugging
    console.log('=== LANGCHAIN SQL DATABASE INFO ===');
    const tableInfo = await this.sqlDb.getTableInfo();
    console.log('Table info available', tableInfo);

    // Create SQL toolkit
    const toolkit = new SqlToolkit(this.sqlDb, this.llm);

    // Create the SQL agent with better configuration
    this.agentExecutor = await createSqlAgent(this.llm, toolkit, {
      topK: 10,
      // maxIterations: 20, // Increase max iterations
      // verbose: true, // Enable verbose logging
      prefix: `You are an agent designed to interact with a PostgreSQL database.
Given an input question, create a syntactically correct PostgreSQL query to run.
Use table names without schema qualification (e.g., users, plans, etc.) as tables are in the public schema.

You have access to the following tools:
- sql_db_query: Execute a SQL query against the database and get back the result. If the query is not correct, an error will be returned. If an error is returned, rewrite the query, check the query, and try again.
- sql_db_schema: Get the schema and sample rows for specific tables.
- sql_db_list_tables: List all tables in the database.
- sql_db_query_checker: Check if your query is correct before executing it.

IMPORTANT:
1. When asked to list data from a table, use sql_db_query to execute a SELECT query
2. Always limit your query to at most 10 results unless specified otherwise
3. After getting the query results, format them nicely for the user
4. NEVER make up data - only return actual query results`,
      suffix: `Begin!

Question: {input}
Thought: I should look at the tables in the database to understand what I'm working with.
{agent_scratchpad}`,
    });
  }

  private getOrCreateMemory(sessionId: string): BufferMemory {
    if (!this.sessions.has(sessionId)) {
      this.sessions.set(
        sessionId,
        new BufferMemory({
          memoryKey: 'chat_history',
          returnMessages: true,
        }),
      );
    }
    const memory = this.sessions.get(sessionId);
    if (!memory) {
      throw new Error(`Memory not found for session ${sessionId}`);
    }
    return memory;
  }

  async chat(message: string, sessionId: string): Promise<string> {
    try {
      const memory = this.getOrCreateMemory(sessionId);

      // Log database connection info for debugging
      console.log('=== DATABASE DEBUG INFO ===');
      console.log('DataSource connected:', this.dataSource.isInitialized);
      console.log('Database name:', this.dataSource.options.database);
      console.log('Database host:', (this.dataSource.options as any).host);

      // Test a direct query to verify we're hitting the right database
      const testQuery = await this.dataSource.query(
        'SELECT COUNT(*) as count FROM users',
      );
      console.log('Direct user count query result:', testQuery);

      console.log('=== LANGCHAIN AGENT DEBUG ===');
      console.log('User message:', message);

      // If the message is asking for plans specifically, we can help the agent
      let enhancedMessage = message;
      if (
        message.toLowerCase().includes('plans') &&
        message.toLowerCase().includes('list')
      ) {
        enhancedMessage = `${message}. Execute this SQL query: SELECT * FROM plans;`;
      }

      // Execute the agent
      const result = await this.agentExecutor.call({
        input: enhancedMessage,
      });

      console.log('Agent result:', result);

      // Save conversation to memory
      await memory.saveContext({ input: message }, { output: result.output });

      // If the agent failed due to max iterations, try a direct query
      if (result.output === 'Agent stopped due to max iterations.') {
        console.log('Agent hit max iterations, trying direct query...');

        // Parse the message to extract table name
        const tableMatch = message.match(/(\w+)\s+table/i);
        if (tableMatch) {
          const tableName = tableMatch[1];
          try {
            const directResult = await this.dataSource.query(
              `SELECT * FROM "${tableName}" LIMIT 10`,
            );

            if (directResult && directResult.length > 0) {
              // Format the results nicely
              const formatted = this.formatQueryResults(
                directResult,
                tableName,
              );
              return formatted;
            }
          } catch (error) {
            console.error('Direct query failed:', error);
          }
        }

        return "I'm having trouble executing the query. Please try rephrasing your request or be more specific about what you want to see.";
      }

      return result.output;
    } catch (error) {
      console.error('AI Chat Error:', error);
      // @ts-ignore
      return `I encountered an error: ${error.message}. Please try rephrasing your request or contact support if the issue persists.`;
    }
  }

  private formatQueryResults(results: any[], tableName: string): string {
    if (!results || results.length === 0) {
      return `No records found in the ${tableName} table.`;
    }

    let output = `Here are the ${tableName} from the database:\n\n`;

    // Get column names
    const columns = Object.keys(results[0]);

    // Create a table-like format
    results.forEach((row, index) => {
      output += `**${tableName} ${index + 1}:**\n`;
      columns.forEach((col) => {
        output += `- ${col}: ${row[col]}\n`;
      });
      output += '\n';
    });

    output += `\nTotal records shown: ${results.length}`;

    return output;
  }

  // Clear session memory
  clearSession(sessionId: string): void {
    this.sessions.delete(sessionId);
  }

  // Get conversation history
  async getConversationHistory(sessionId: string): Promise<any> {
    const memory = this.sessions.get(sessionId);
    if (memory) {
      return await memory.loadMemoryVariables({});
    }
    return { chat_history: [] };
  }
}
