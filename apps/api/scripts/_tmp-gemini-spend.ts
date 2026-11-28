import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const geminiAgg = await prisma.$queryRaw<
    Array<{
      provider: string;
      requestType: string;
      cnt: number;
      cost_sum: number;
      in_tok: number;
      out_tok: number;
    }>
  >`
    SELECT provider, "requestType", COUNT(*)::int as cnt,
           COALESCE(SUM("estimatedCost"),0)::float as cost_sum,
           COALESCE(SUM("inputTokens"),0)::float as in_tok,
           COALESCE(SUM("outputTokens"),0)::float as out_tok
    FROM "ProviderUsage"
    WHERE lower(provider) LIKE '%gemini%' OR lower(COALESCE(model,'')) LIKE '%gemini%'
    GROUP BY provider, "requestType"
    ORDER BY cost_sum DESC
  `;
  console.log('ALL_TIME_GEMINI', JSON.stringify(geminiAgg, null, 2));

  const byDay = await prisma.$queryRaw`
    SELECT date_trunc('day', "createdAt") as day,
           COUNT(*)::int as cnt,
           COALESCE(SUM("estimatedCost"),0)::float as cost_sum
    FROM "ProviderUsage"
    WHERE lower(provider) LIKE '%gemini%' OR lower(COALESCE(model,'')) LIKE '%gemini%'
    GROUP BY 1
    ORDER BY 1 DESC
    LIMIT 14
  `;
  console.log('BY_DAY', JSON.stringify(byDay, null, 2));

  const top = await prisma.$queryRaw`
    SELECT provider, "requestType", model, "estimatedCost"::float as cost,
           "inputTokens", "outputTokens", "createdAt"
    FROM "ProviderUsage"
    WHERE lower(provider) LIKE '%gemini%' OR lower(COALESCE(model,'')) LIKE '%gemini%'
    ORDER BY "estimatedCost" DESC NULLS LAST
    LIMIT 30
  `;
  console.log('TOP_COST', JSON.stringify(top, null, 2));

  const providers = await prisma.$queryRaw`
    SELECT provider, COUNT(*)::int as cnt, COALESCE(SUM("estimatedCost"),0)::float as cost_sum
    FROM "ProviderUsage"
    GROUP BY provider
    ORDER BY cost_sum DESC
  `;
  console.log('ALL_PROVIDERS', JSON.stringify(providers, null, 2));

  const tts = await prisma.$queryRaw`
    SELECT COUNT(*)::int as cnt,
           COALESCE(SUM("estimatedCost"),0)::float as cost_sum,
           COALESCE(SUM("inputTokens"),0)::float as in_tok,
           COALESCE(SUM("outputTokens"),0)::float as out_tok
    FROM "ProviderUsage"
    WHERE lower(provider) LIKE '%gemini%'
      AND (
        lower("requestType") LIKE '%tts%'
        OR lower("requestType") LIKE '%speech%'
        OR lower("requestType") LIKE '%narration%'
        OR lower(COALESCE(model,'')) LIKE '%tts%'
      )
  `;
  console.log('TTS_LIKE', JSON.stringify(tts, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
