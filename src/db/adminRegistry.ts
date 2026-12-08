import {
  asc,
  desc,
  eq,
  getTableColumns,
  getTableName,
  sql,
} from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import JSZip from 'jszip';
import { db } from './index.ts';
import * as schema from './schema.ts';

export interface DbColumnMeta {
  key: string;
  dbName: string;
  dataType: string;
  notNull: boolean;
  hasDefault: boolean;
  isPrimary: boolean;
  hidden: boolean;
  readOnly: boolean;
}

export interface DbTableEntry {
  tableName: string;
  label: string;
  group: string;
  table: PgTable;
  columns: DbColumnMeta[];
  columnMap: Record<string, PgColumn>;
  hiddenKeys: Set<string>;
  readOnlyKeys: Set<string>;
  singleton?: boolean;
}

const RAW_REGISTRY: Array<{
  label: string;
  group: string;
  table: PgTable;
  hiddenKeys?: string[];
  readOnlyKeys?: string[];
  singleton?: boolean;
}> = [
  // Users & Access Control
  {
    label: 'Users & Partners (Profiles)',
    group: 'Users & Access Control',
    table: schema.profiles,
    hiddenKeys: ['passwordHash'],
    readOnlyKeys: ['id', 'uid', 'passwordHash', 'createdAt', 'updatedAt'],
  },
  { label: 'Roles', group: 'Users & Access Control', table: schema.roles },
  { label: 'User Roles', group: 'Users & Access Control', table: schema.userRoles },
  { label: 'Notifications', group: 'Users & Access Control', table: schema.notifications },
  { label: 'Support Tickets', group: 'Users & Access Control', table: schema.supportTickets },
  { label: 'Consent Records', group: 'Users & Access Control', table: schema.consentRecords },

  // Services & Directory
  { label: 'Service Categories', group: 'Services & Locations', table: schema.serviceCategories },
  { label: 'Services', group: 'Services & Locations', table: schema.services },
  { label: 'Service Requirements', group: 'Services & Locations', table: schema.serviceRequirements },
  { label: 'Service Sources', group: 'Services & Locations', table: schema.serviceSources },
  { label: 'Provinces (7)', group: 'Services & Locations', table: schema.provinces },
  { label: 'Districts (77)', group: 'Services & Locations', table: schema.districts },
  { label: 'Municipalities', group: 'Services & Locations', table: schema.municipalities },
  { label: 'Wards', group: 'Services & Locations', table: schema.wards },
  { label: 'Offices', group: 'Services & Locations', table: schema.offices },
  { label: 'Office Contacts', group: 'Services & Locations', table: schema.officeContacts },
  { label: 'Private / NGO Institutions', group: 'Services & Locations', table: schema.institutions },

  // Requests & Documents
  { label: 'Service Requests', group: 'Requests & Documents', table: schema.serviceRequests },
  { label: 'Assistance Types', group: 'Requests & Documents', table: schema.assistanceTypes },
  { label: 'Applications', group: 'Requests & Documents', table: schema.applications },
  { label: 'Application Documents', group: 'Requests & Documents', table: schema.applicationDocuments },
  { label: 'Citizen Documents Wallet', group: 'Requests & Documents', table: schema.citizenDocuments },
  { label: 'Payments', group: 'Requests & Documents', table: schema.payments },
  { label: 'Public Reports', group: 'Requests & Documents', table: schema.reports },
  { label: 'Report Attachments', group: 'Requests & Documents', table: schema.reportAttachments },

  // Business Near Me
  { label: 'Business Categories', group: 'Business Near Me', table: schema.businessCategories },
  { label: 'Local Businesses', group: 'Business Near Me', table: schema.localBusinesses },
  { label: 'Business Products & Services', group: 'Business Near Me', table: schema.businessOfferings },
  { label: 'Business Inquiries', group: 'Business Near Me', table: schema.businessInquiries },

  // Our Partner & Community
  { label: 'Community Topics', group: 'Community & Our Partner', table: schema.communityTopics },
  { label: 'Community & Partner Posts', group: 'Community & Our Partner', table: schema.communityPosts },
  { label: 'Post Comments', group: 'Community & Our Partner', table: schema.postComments },
  { label: 'Post Likes', group: 'Community & Our Partner', table: schema.postLikes },
  { label: 'User & Partner Follows', group: 'Community & Our Partner', table: schema.userFollows },

  // Shop, Bookings, Education & Jobs
  { label: 'Shop Categories', group: 'Shop, Bookings & Academy', table: schema.shopCategories },
  { label: 'Shop Products', group: 'Shop, Bookings & Academy', table: schema.shopProducts },
  { label: 'Shop Orders', group: 'Shop, Bookings & Academy', table: schema.shopOrders },
  { label: 'Booking Offerings', group: 'Shop, Bookings & Academy', table: schema.bookingOfferings },
  { label: 'Booking Orders', group: 'Shop, Bookings & Academy', table: schema.bookingOrders },
  { label: 'Course Categories', group: 'Shop, Bookings & Academy', table: schema.courseCategories },
  { label: 'Education Courses', group: 'Shop, Bookings & Academy', table: schema.courses },
  { label: 'Course Enrollments', group: 'Shop, Bookings & Academy', table: schema.courseEnrollments },
  { label: 'Job Vacancies', group: 'Shop, Bookings & Academy', table: schema.vacancies },
  { label: 'Job Applications', group: 'Shop, Bookings & Academy', table: schema.jobApplications },

  // Wecare4love Healthcare
  { label: 'Wecare4love Facilities', group: 'Wecare4love Healthcare', table: schema.wecareFacilities },
  { label: 'Wecare4love Doctors', group: 'Wecare4love Healthcare', table: schema.wecareDoctors },
  { label: 'Blood Donors & Banks', group: 'Wecare4love Healthcare', table: schema.wecareBloodDonors },
  { label: 'Ambulance Fleet', group: 'Wecare4love Healthcare', table: schema.wecareAmbulances },
  { label: 'Wecare4love Bookings', group: 'Wecare4love Healthcare', table: schema.wecareBookings },
  { label: 'Patient Health Records', group: 'Wecare4love Healthcare', table: schema.wecarePatientRecords },

  // CMS, Settings & Audit
  {
    label: 'Site Settings & Theme',
    group: 'CMS, Media & Audit',
    table: schema.siteSettings,
    singleton: true,
    readOnlyKeys: ['id', 'updatedAt'],
  },
  { label: 'Live Notice Marquee', group: 'CMS, Media & Audit', table: schema.marqueeNotices },
  { label: 'Hero Carousel Photos', group: 'CMS, Media & Audit', table: schema.heroCarouselPhotos },
  { label: 'News & Verified Notices', group: 'CMS, Media & Audit', table: schema.news },
  { label: 'Verification Records', group: 'CMS, Media & Audit', table: schema.verificationRecords },
  { label: 'Audit Logs', group: 'CMS, Media & Audit', table: schema.auditLogs },
];

export const DB_TABLE_REGISTRY: DbTableEntry[] = RAW_REGISTRY.map((item) => {
  const tableName = getTableName(item.table);
  const drizzleCols = getTableColumns(item.table) as Record<string, PgColumn>;
  const hiddenKeys = new Set(item.hiddenKeys || []);
  const readOnlyKeys = new Set(item.readOnlyKeys || ['id', 'createdAt', 'updatedAt']);

  const columns: DbColumnMeta[] = Object.entries(drizzleCols)
    .filter(([key]) => !hiddenKeys.has(key))
    .map(([key, col]) => ({
      key,
      dbName: col.name,
      dataType: String(col.dataType || 'string'),
      notNull: Boolean(col.notNull),
      hasDefault: Boolean(col.hasDefault),
      isPrimary: Boolean(col.primary),
      hidden: false,
      readOnly: readOnlyKeys.has(key) || Boolean(col.primary),
    }));

  return {
    tableName,
    label: item.label,
    group: item.group,
    table: item.table,
    columns,
    columnMap: drizzleCols as Record<string, PgColumn>,
    hiddenKeys,
    readOnlyKeys,
    singleton: item.singleton,
  };
});

export const DB_TABLE_MAP: Map<string, DbTableEntry> = new Map(
  DB_TABLE_REGISTRY.map((entry) => [entry.tableName, entry])
);

export function getSelectProjection(entry: DbTableEntry): Record<string, PgColumn> {
  const projection: Record<string, PgColumn> = {};
  for (const col of entry.columns) {
    const ref = entry.columnMap[col.key];
    if (ref) projection[col.key] = ref;
  }
  return projection;
}

export function serializeDbRow(row: Record<string, unknown>, entry: DbTableEntry): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const col of entry.columns) {
    const val = row[col.key];
    if (val instanceof Date) {
      out[col.key] = val.toISOString();
    } else {
      out[col.key] = val ?? null;
    }
  }
  return out;
}

export function coerceRowValues(
  entry: DbTableEntry,
  rawPayload: Record<string, unknown>,
  mode: 'insert' | 'update'
): { values: Record<string, unknown>; error?: string } {
  const values: Record<string, unknown> = {};

  for (const col of entry.columns) {
    if (col.readOnly || col.isPrimary) continue;
    if (!(col.key in rawPayload)) {
      if (mode === 'insert' && col.notNull && !col.hasDefault) {
        return { values: {}, error: `Column "${col.key}" is required.` };
      }
      continue;
    }

    const raw = rawPayload[col.key];
    if (raw === null || raw === undefined) {
      if (col.notNull && !col.hasDefault) {
        return { values: {}, error: `Column "${col.key}" cannot be empty.` };
      }
      if (!col.notNull) {
        values[col.key] = null;
      }
      continue;
    }

    if (col.dataType === 'boolean') {
      if (typeof raw === 'boolean') {
        values[col.key] = raw;
      } else if (typeof raw === 'string') {
        const lower = raw.trim().toLowerCase();
        values[col.key] = lower === 'true' || lower === '1' || lower === 'yes';
      } else {
        values[col.key] = Boolean(raw);
      }
    } else if (col.dataType === 'number') {
      if (raw === '' && !col.notNull) {
        values[col.key] = null;
      } else {
        const num = Number(raw);
        if (!Number.isFinite(num)) {
          return { values: {}, error: `Column "${col.key}" must be a valid number.` };
        }
        values[col.key] = Math.trunc(num);
      }
    } else if (col.dataType === 'date') {
      if (raw === '' && !col.notNull) {
        values[col.key] = null;
      } else {
        const d = new Date(String(raw));
        if (Number.isNaN(d.getTime())) {
          return { values: {}, error: `Column "${col.key}" must be a valid date/timestamp.` };
        }
        values[col.key] = d;
      }
    } else {
      values[col.key] = typeof raw === 'string' ? raw : JSON.stringify(raw);
    }
  }

  if (mode === 'update' && entry.columnMap.updatedAt && !entry.readOnlyKeys.has('updatedAt')) {
    values.updatedAt = new Date();
  }
  if (mode === 'update' && entry.tableName === 'site_settings') {
    values.updatedAt = new Date();
  }

  return { values };
}

export async function queryTableRows(
  entry: DbTableEntry,
  options: { search?: string; sortBy?: string; sortDir?: 'asc' | 'desc'; page?: number; limit?: number }
) {
  const projection = getSelectProjection(entry);
  const page = Math.max(1, options.page || 1);
  const limit = Math.min(200, Math.max(1, options.limit || 25));
  const offset = (page - 1) * limit;

  const sortCol =
    (options.sortBy && !entry.hiddenKeys.has(options.sortBy) && entry.columnMap[options.sortBy]) ||
    entry.columnMap.id ||
    Object.values(projection)[0];
  const orderExpr = options.sortDir === 'asc' ? asc(sortCol) : desc(sortCol);

  const search = (options.search || '').trim();
  let whereClause = undefined;
  if (search) {
    const pattern = `%${search}%`;
    const conditions = entry.columns.slice(0, 14).map((col) => {
      const colRef = entry.columnMap[col.key];
      return sql`COALESCE(CAST(${colRef} AS TEXT), '') ILIKE ${pattern}`;
    });
    if (conditions.length === 1) {
      whereClause = conditions[0];
    } else if (conditions.length > 1) {
      whereClause = sql.join(conditions, sql` OR `);
    }
  }

  const countQuery = whereClause
    ? db.select({ count: sql<number>`count(*)::int` }).from(entry.table).where(whereClause)
    : db.select({ count: sql<number>`count(*)::int` }).from(entry.table);

  const rowsQuery = whereClause
    ? db
        .select(projection)
        .from(entry.table)
        .where(whereClause)
        .orderBy(orderExpr)
        .limit(limit)
        .offset(offset)
    : db.select(projection).from(entry.table).orderBy(orderExpr).limit(limit).offset(offset);

  const [countRes, rawRows] = await Promise.all([countQuery, rowsQuery]);
  return {
    total: countRes[0]?.count ?? 0,
    page,
    limit,
    rows: rawRows.map((r) => serializeDbRow(r as Record<string, unknown>, entry)),
  };
}

export async function fetchAllRowsForTable(entry: DbTableEntry, maxRows = 20000) {
  const projection = getSelectProjection(entry);
  const sortCol = entry.columnMap.id || Object.values(projection)[0];
  const rawRows = await db.select(projection).from(entry.table).orderBy(asc(sortCol)).limit(maxRows);
  return rawRows.map((r) => serializeDbRow(r as Record<string, unknown>, entry));
}

function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let str = typeof value === 'object' ? JSON.stringify(value) : String(value);
  // Neutralize spreadsheet formula injection vectors (=, +, -, @, tab, CR)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvContent(columns: DbColumnMeta[], rows: Record<string, unknown>[]): string {
  const header = columns.map((c) => escapeCsvCell(c.dbName)).join(',');
  const lines = rows.map((row) => columns.map((c) => escapeCsvCell(row[c.key])).join(','));
  // UTF-8 BOM ensures Microsoft Excel renders Nepali Devanagari text cleanly
  return `\uFEFF${[header, ...lines].join('\r\n')}`;
}

function escapeXml(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
    // Strip invalid XML 1.0 control characters
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
}

function sanitizeSheetName(name: string, used: Set<string>): string {
  let clean = name.replace(/[\\/?*[\]:]/g, '_').slice(0, 31) || 'Sheet';
  let counter = 2;
  while (used.has(clean.toLowerCase())) {
    const suffix = `_${counter}`;
    clean = `${clean.slice(0, 31 - suffix.length)}${suffix}`;
    counter += 1;
  }
  used.add(clean.toLowerCase());
  return clean;
}

export function buildExcelSpreadsheetXml(
  sheets: Array<{ name: string; columns: DbColumnMeta[]; rows: Record<string, unknown>[] }>
): string {
  const usedNames = new Set<string>();
  const worksheetsXml = sheets
    .map((sheet) => {
      const safeName = sanitizeSheetName(sheet.name, usedNames);
      const headerCells = sheet.columns
        .map(
          (col) =>
            `<Cell ss:StyleID="Header"><Data ss:Type="String">${escapeXml(col.dbName)}</Data></Cell>`
        )
        .join('');
      const rowsXml = sheet.rows
        .map((row) => {
          const cells = sheet.columns
            .map((col) => {
              const val = row[col.key];
              if (val === null || val === undefined) {
                return `<Cell><Data ss:Type="String"></Data></Cell>`;
              }
              if (typeof val === 'number' && Number.isFinite(val)) {
                return `<Cell><Data ss:Type="Number">${val}</Data></Cell>`;
              }
              let str = typeof val === 'object' ? JSON.stringify(val) : String(val);
              if (/^[=+\-@\t\r]/.test(str)) {
                str = `'${str}`;
              }
              return `<Cell><Data ss:Type="String">${escapeXml(str)}</Data></Cell>`;
            })
            .join('');
          return `<Row>${cells}</Row>`;
        })
        .join('\n');

      return `<Worksheet ss:Name="${escapeXml(safeName)}">
<Table>
<Row>${headerCells}</Row>
${rowsXml}
</Table>
</Worksheet>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
<Styles>
 <Style ss:ID="Default" ss:Name="Normal">
  <Font ss:FontName="Calibri" ss:Size="10" ss:Color="#102A43"/>
 </Style>
 <Style ss:ID="Header">
  <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#FFFFFF"/>
  <Interior ss:Color="#102A43" ss:Pattern="Solid"/>
 </Style>
</Styles>
${worksheetsXml}
</Workbook>`;
}

function sqlLiteral(val: unknown): string {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'boolean') return val ? 'TRUE' : 'FALSE';
  if (typeof val === 'number' && Number.isFinite(val)) return String(val);
  const str = typeof val === 'object' ? JSON.stringify(val) : String(val);
  return `'${str.replace(/'/g, "''")}'`;
}

export function buildSqlDumpContent(
  tables: Array<{ entry: DbTableEntry; rows: Record<string, unknown>[] }>
): string {
  const header = [
    '-- NagrikSewa PostgreSQL Data Export',
    `-- Exported At: ${new Date().toISOString()}`,
    '-- Sensitive password hashes are excluded for security.',
    'BEGIN;',
    '',
  ].join('\n');

  const body = tables
    .map(({ entry, rows }) => {
      if (rows.length === 0) {
        return `-- Table "${entry.tableName}" (0 rows)\n`;
      }
      const colList = entry.columns.map((c) => `"${c.dbName}"`).join(', ');
      const inserts = rows.map((row) => {
        const vals = entry.columns.map((c) => sqlLiteral(row[c.key])).join(', ');
        return `INSERT INTO "${entry.tableName}" (${colList}) VALUES (${vals});`;
      });
      return `-- Table "${entry.tableName}" (${rows.length} rows)\n${inserts.join('\n')}\n`;
    })
    .join('\n');

  return `${header}${body}\nCOMMIT;\n`;
}

export async function buildFullDatabaseZipBuffer(
  tables: Array<{ entry: DbTableEntry; rows: Record<string, unknown>[] }>
): Promise<Buffer> {
  const zip = new JSZip();
  const manifest = {
    exportedAt: new Date().toISOString(),
    platform: 'NagrikSewa Database Export',
    totalTables: tables.length,
    totalRows: tables.reduce((acc, t) => acc + t.rows.length, 0),
    tables: tables.map(({ entry, rows }) => ({
      tableName: entry.tableName,
      label: entry.label,
      group: entry.group,
      rowCount: rows.length,
      columns: entry.columns.map((c) => ({
        name: c.dbName,
        type: c.dataType,
        nullable: !c.notNull,
      })),
    })),
  };

  zip.file('manifest.json', JSON.stringify(manifest, null, 2));
  zip.file('full_database.sql', buildSqlDumpContent(tables));

  const csvFolder = zip.folder('csv');
  const jsonFolder = zip.folder('json');

  for (const { entry, rows } of tables) {
    csvFolder?.file(`${entry.tableName}.csv`, buildCsvContent(entry.columns, rows));
    jsonFolder?.file(
      `${entry.tableName}.json`,
      JSON.stringify(
        {
          tableName: entry.tableName,
          label: entry.label,
          rowCount: rows.length,
          columns: entry.columns,
          rows,
        },
        null,
        2
      )
    );
  }

  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 6 } });
}

export async function getDatabaseOverviewStats() {
  const [dbStatsRes, sizeRowsRes] = await Promise.all([
    db.execute(sql`
      SELECT
        current_database() AS db_name,
        pg_database_size(current_database())::bigint AS db_size_bytes,
        version() AS pg_version
    `),
    db.execute(sql`
      SELECT
        relname AS table_name,
        pg_total_relation_size(relid)::bigint AS total_bytes,
        n_live_tup::bigint AS est_rows
      FROM pg_stat_user_tables
    `),
  ]);

  const sizeMap = new Map<string, { totalBytes: number; estRows: number }>();
  for (const r of sizeRowsRes.rows as Array<{ table_name?: string; total_bytes?: string | number; est_rows?: string | number }>) {
    if (r.table_name) {
      sizeMap.set(r.table_name, {
        totalBytes: Number(r.total_bytes || 0),
        estRows: Number(r.est_rows || 0),
      });
    }
  }

  const exactCounts = await Promise.all(
    DB_TABLE_REGISTRY.map(async (entry) => {
      try {
        const res = await db.select({ count: sql<number>`count(*)::int` }).from(entry.table);
        return res[0]?.count ?? 0;
      } catch {
        return sizeMap.get(entry.tableName)?.estRows ?? 0;
      }
    })
  );

  const tables = DB_TABLE_REGISTRY.map((entry, idx) => {
    const stat = sizeMap.get(entry.tableName);
    return {
      tableName: entry.tableName,
      label: entry.label,
      group: entry.group,
      rowCount: exactCounts[idx],
      totalBytes: stat?.totalBytes ?? 0,
      columnCount: entry.columns.length,
      singleton: Boolean(entry.singleton),
      columns: entry.columns,
    };
  });

  const dbMetaRow = (dbStatsRes.rows[0] || {}) as {
    db_name?: string;
    db_size_bytes?: string | number;
    pg_version?: string;
  };

  const rawPgVersion = String(dbMetaRow.pg_version || 'PostgreSQL');
  const shortVersion = rawPgVersion.split(' on ')[0] || rawPgVersion;

  return {
    database: {
      engine: 'Cloud SQL PostgreSQL',
      name: String(dbMetaRow.db_name || 'nagriksewa'),
      version: shortVersion,
      sizeBytes: Number(dbMetaRow.db_size_bytes || 0),
      totalTables: tables.length,
      totalRecords: tables.reduce((sum, t) => sum + t.rowCount, 0),
      uptimeSeconds: Math.floor(process.uptime()),
      nodeVersion: process.version,
    },
    tables,
  };
}
