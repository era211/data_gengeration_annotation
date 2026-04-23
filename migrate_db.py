"""Database migration script to add new fields to datasets table.

Run this script with: python migrate_db.py
"""
import sqlite3
import os


def migrate_database():
    """Add new columns to datasets table."""
    
    db_path = os.path.join(os.path.dirname(__file__), 'dataset_annotation.db')
    
    if not os.path.exists(db_path):
        print(f"Error: Database file not found at {db_path}")
        return False
    
    print(f"Connecting to database: {db_path}")
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    try:
        print("\nChecking current datasets table schema...")
        cursor.execute("PRAGMA table_info(datasets)")
        columns = cursor.fetchall()
        existing_columns = [col[1] for col in columns]
        print(f"Existing columns: {existing_columns}")
        
        columns_to_add = [
            ('status', "TEXT DEFAULT 'draft'"),
            ('submitted_at', 'TIMESTAMP'),
            ('reviewer', 'TEXT'),
            ('reviewed_at', 'TIMESTAMP'),
            ('reject_reason', 'TEXT'),
        ]
        
        print("\nAdding new columns...")
        
        for col_name, col_def in columns_to_add:
            if col_name in existing_columns:
                print(f"  ✓ Column '{col_name}' already exists, skipping...")
                continue
            
            try:
                sql = f"ALTER TABLE datasets ADD COLUMN {col_name} {col_def}"
                print(f"  Executing: {sql}")
                cursor.execute(sql)
                print(f"  ✓ Column '{col_name}' added successfully")
            except Exception as e:
                print(f"  ✗ Error adding column '{col_name}': {e}")
        
        conn.commit()
        print("\n✓ Migration completed successfully!")
        
        print("\nVerifying the changes...")
        cursor.execute("PRAGMA table_info(datasets)")
        columns = cursor.fetchall()
        print("\nFinal datasets table schema:")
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
    print("Database Migration Script")
    print("=" * 60)
    print("\nThis script will add the following columns to the datasets table:")
    print("  - status (TEXT, default: 'draft')")
    print("  - submitted_at (TIMESTAMP)")
    print("  - reviewer (TEXT)")
    print("  - reviewed_at (TIMESTAMP)")
    print("  - reject_reason (TEXT)")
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
