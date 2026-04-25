"""Database migration script to add multi-level review fields and analytics tables.

Run this script with: python migrate_db.py
"""
import sqlite3
import os


def get_existing_columns(cursor, table_name):
    """Get existing columns for a table."""
    cursor.execute(f"PRAGMA table_info({table_name})")
    columns = cursor.fetchall()
    return [col[1] for col in columns]


def table_exists(cursor, table_name):
    """Check if a table exists."""
    cursor.execute(
        "SELECT name FROM sqlite_master WHERE type='table' AND name=?",
        (table_name,)
    )
    return cursor.fetchone() is not None


def migrate_database():
    """Add new columns for multi-level review and create review_records table."""
    
    db_path = os.path.join(os.path.dirname(__file__), 'dataset_annotation.db')
    
    if not os.path.exists(db_path):
        print(f"Error: Database file not found at {db_path}")
        return False
    
    print(f"Connecting to database: {db_path}")
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    try:
        print("\n" + "=" * 60)
        print("Migrating datasets table...")
        print("=" * 60)
        
        datasets_columns = get_existing_columns(cursor, 'datasets')
        print(f"Existing columns: {datasets_columns}")
        
        datasets_columns_to_add = [
            ('status', "TEXT DEFAULT 'draft'"),
            ('submitted_at', 'TIMESTAMP'),
            ('reviewer', 'TEXT'),
            ('reviewed_at', 'TIMESTAMP'),
            ('reject_reason', 'TEXT'),
            ('review_mode', "TEXT DEFAULT 'quick'"),
            ('review_completed', 'INTEGER DEFAULT 0'),
            ('reviewed_count', 'INTEGER DEFAULT 0'),
            ('approved_count', 'INTEGER DEFAULT 0'),
            ('rejected_count', 'INTEGER DEFAULT 0'),
            ('current_review_level', "TEXT DEFAULT 'first_review'"),
            ('required_review_levels', 'TEXT DEFAULT \'["first_review", "second_review"]\''),
            ('first_review_completed', 'INTEGER DEFAULT 0'),
            ('second_review_completed', 'INTEGER DEFAULT 0'),
            ('final_review_completed', 'INTEGER DEFAULT 0'),
            ('first_reviewer', 'TEXT'),
            ('second_reviewer', 'TEXT'),
            ('final_reviewer', 'TEXT'),
            ('first_reviewed_at', 'TIMESTAMP'),
            ('second_reviewed_at', 'TIMESTAMP'),
            ('final_reviewed_at', 'TIMESTAMP'),
            ('review_assignment_mode', "TEXT DEFAULT 'manual'"),
            ('assigned_first_reviewer', 'TEXT'),
            ('assigned_second_reviewer', 'TEXT'),
            ('assigned_final_reviewer', 'TEXT'),
            ('has_disputes', 'INTEGER DEFAULT 0'),
            ('dispute_count', 'INTEGER DEFAULT 0'),
        ]
        
        print("\nAdding new columns to datasets table...")
        
        for col_name, col_def in datasets_columns_to_add:
            if col_name in datasets_columns:
                print(f"  ✓ Column '{col_name}' already exists, skipping...")
                continue
            
            try:
                sql = f"ALTER TABLE datasets ADD COLUMN {col_name} {col_def}"
                print(f"  Executing: {sql}")
                cursor.execute(sql)
                print(f"  ✓ Column '{col_name}' added successfully")
            except Exception as e:
                print(f"  ✗ Error adding column '{col_name}': {e}")
        
        print("\n" + "=" * 60)
        print("Migrating data_items table...")
        print("=" * 60)
        
        data_items_columns = get_existing_columns(cursor, 'data_items')
        print(f"Existing columns: {data_items_columns}")
        
        data_items_columns_to_add = [
            ('reviewer', 'TEXT'),
            ('reviewed_at', 'TIMESTAMP'),
            ('review_comment', 'TEXT'),
            ('current_review_level', "TEXT DEFAULT 'first_review'"),
            ('first_review_status', 'TEXT'),
            ('second_review_status', 'TEXT'),
            ('final_review_status', 'TEXT'),
            ('first_reviewer', 'TEXT'),
            ('second_reviewer', 'TEXT'),
            ('final_reviewer', 'TEXT'),
            ('first_review_comment', 'TEXT'),
            ('second_review_comment', 'TEXT'),
            ('final_review_comment', 'TEXT'),
            ('first_reviewed_at', 'TIMESTAMP'),
            ('second_reviewed_at', 'TIMESTAMP'),
            ('final_reviewed_at', 'TIMESTAMP'),
            ('error_types', 'TEXT'),
            ('dispute_status', "TEXT DEFAULT 'none'"),
            ('dispute_reason', 'TEXT'),
            ('dispute_escalated_to', 'TEXT'),
            ('dispute_resolved_by', 'TEXT'),
            ('dispute_resolved_at', 'TIMESTAMP'),
            ('dispute_resolution', 'TEXT'),
        ]
        
        print("\nAdding new columns to data_items table...")
        
        for col_name, col_def in data_items_columns_to_add:
            if col_name in data_items_columns:
                print(f"  ✓ Column '{col_name}' already exists, skipping...")
                continue
            
            try:
                sql = f"ALTER TABLE data_items ADD COLUMN {col_name} {col_def}"
                print(f"  Executing: {sql}")
                cursor.execute(sql)
                print(f"  ✓ Column '{col_name}' added successfully")
            except Exception as e:
                print(f"  ✗ Error adding column '{col_name}': {e}")
        
        print("\n" + "=" * 60)
        print("Creating review_records table...")
        print("=" * 60)
        
        if not table_exists(cursor, 'review_records'):
            create_review_records_sql = """
            CREATE TABLE review_records (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                dataset_id INTEGER NOT NULL,
                data_item_id INTEGER,
                review_level TEXT NOT NULL,
                reviewer TEXT NOT NULL,
                approved INTEGER NOT NULL,
                reject_reason TEXT,
                error_types TEXT,
                review_comments TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (dataset_id) REFERENCES datasets (id),
                FOREIGN KEY (data_item_id) REFERENCES data_items (id)
            )
            """
            print("  Creating review_records table...")
            cursor.execute(create_review_records_sql)
            print("  ✓ review_records table created successfully")
            
            print("  Creating indexes...")
            cursor.execute("CREATE INDEX idx_review_records_dataset ON review_records(dataset_id)")
            cursor.execute("CREATE INDEX idx_review_records_item ON review_records(data_item_id)")
            print("  ✓ Indexes created successfully")
        else:
            print("  ✓ review_records table already exists")
        
        conn.commit()
        print("\n" + "=" * 60)
        print("✓ Migration completed successfully!")
        print("=" * 60)
        
        print("\nVerifying datasets table schema...")
        cursor.execute("PRAGMA table_info(datasets)")
        columns = cursor.fetchall()
        print("\nFinal datasets table columns:")
        for col in columns:
            print(f"  {col[1]}: {col[2]}")
        
        print("\nVerifying data_items table schema...")
        cursor.execute("PRAGMA table_info(data_items)")
        columns = cursor.fetchall()
        print("\nFinal data_items table columns:")
        for col in columns:
            print(f"  {col[1]}: {col[2]}")
        
        return True
        
    except Exception as e:
        print(f"\n✗ Error during migration: {e}")
        import traceback
        traceback.print_exc()
        conn.rollback()
        return False
    finally:
        conn.close()


if __name__ == "__main__":
    print("=" * 60)
    print("Database Migration Script - Multi-Level Review Support")
    print("=" * 60)
    print("\nThis script will add the following features:")
    print("\n1. New columns in datasets table:")
    print("   - review_mode, review_completed, reviewed_count, approved_count, rejected_count")
    print("   - current_review_level, required_review_levels")
    print("   - first_review_completed, second_review_completed, final_review_completed")
    print("   - first_reviewer, second_reviewer, final_reviewer")
    print("   - first_reviewed_at, second_reviewed_at, final_reviewed_at")
    print("   - review_assignment_mode, assigned_first_reviewer, assigned_second_reviewer, assigned_final_reviewer")
    print("   - has_disputes, dispute_count")
    print("\n2. New columns in data_items table:")
    print("   - reviewer, reviewed_at, review_comment")
    print("   - current_review_level")
    print("   - first_review_status, second_review_status, final_review_status")
    print("   - first_reviewer, second_reviewer, final_reviewer")
    print("   - first_review_comment, second_review_comment, final_review_comment")
    print("   - first_reviewed_at, second_reviewed_at, final_reviewed_at")
    print("   - error_types")
    print("   - dispute_status, dispute_reason, dispute_escalated_to, dispute_resolved_by, dispute_resolved_at, dispute_resolution")
    print("\n3. New table: review_records (for tracking all review actions)")
    print("\nWARNING: Please backup your database before proceeding!")
    print("\nDo you want to continue? (y/n)")
    
    try:
        response = input().strip().lower()
        if response == 'y' or response == 'yes':
            migrate_database()
        else:
            print("\nMigration cancelled by user.")
    except KeyboardInterrupt:
        print("\nMigration cancelled by user.")
