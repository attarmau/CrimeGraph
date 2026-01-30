import pandas as pd
import os
import re

def cleanup_csv_files(directory):
    """Deletes all .csv files in the specified directory."""
    if not os.path.exists(directory):
        return
        
    print(f"\n🧹 Cleaning up existing CSV files in: {directory}")
    for filename in os.listdir(directory):
        if filename.endswith(".csv"):
            file_path = os.path.join(directory, filename)
            try:
                if os.path.isfile(file_path):
                    os.remove(file_path)
                    print(f"   Deleted: {filename}")
            except Exception as e:
                print(f"   Error deleting {filename}: {e}")
    print("Cleanup complete. Starting conversion...")


def excel_to_csv_by_sheet(excel_file_path, output_dir="."):
    """
    Reads all sheets from an Excel file, cleans data types, and saves each sheet 
    to a separate CSV file with shell-safe names.
    """
    try:
        # 1. CLEANUP
        cleanup_csv_files(output_dir)
        
        # Create the output directory if it doesn't exist
        os.makedirs(output_dir, exist_ok=True)

        print(f"Reading all sheets from: {excel_file_path}")
        
        xls = pd.ExcelFile(excel_file_path)
        sheet_names = xls.sheet_names

        # Clean the base name for safe use in the filename
        base_name_raw = os.path.splitext(os.path.basename(excel_file_path))[0]
        cleaned_base_name = re.sub(r'[^a-zA-Z0-9_]+', '_', base_name_raw).strip('_')

        for sheet_name in sheet_names:
            print(f"\nProcessing sheet: {sheet_name}")

            # Determine the header row based on the sheet name
            header_row = 0
            if sheet_name == 'Calling-Called':
                 print(f"Special handling for '{sheet_name}': Setting header to row 2 (index 1).")
                 header_row = 1
            
            # Read the sheet into a pandas DataFrame
            df = pd.read_excel(xls, sheet_name=sheet_name, header=header_row)

            # 2. COLUMN CLEANUP
            # Clean up column names (replacing spaces and special chars)
            df.columns = df.columns.astype(str) \
                                   .str.replace(r'[^A-Za-z0-9_]+', '', regex=True) \
                                   .str.replace(' ', '_')
            
            # Drop any columns that may have become unnamed 
            df = df.loc[:, ~df.columns.str.contains('^Unnamed')]


            # 3. DATA TYPE CLEANUP (The fix for the "4001.0" error)
            # Identify and convert ID columns to nullable integer type (Int64)
            id_columns_to_convert = [col for col in df.columns if col.upper() == 'ID' or col.upper().endswith('_ID')]
            for col in id_columns_to_convert:
                try:
                    # Convert to numeric first (coercing non-numeric values to NaN), then to nullable integer
                    df[col] = pd.to_numeric(df[col], errors='coerce').astype('Int64')
                    # print(f"   Converted column '{col}' to nullable integer (Int64).")
                except Exception as e:
                    print(f"   Warning: Could not convert column '{col}' to Int64: {e}. Keeping original type.")


            # 4. SAVE TO SAFE FILENAME
            # Clean the sheet name
            cleaned_sheet_name = re.sub(r'[^a-zA-Z0-9_]+', '_', sheet_name).strip('_')
            
            # Construct the safe output CSV file name
            output_filename = f"{cleaned_base_name}_{cleaned_sheet_name}.csv"
            output_path = os.path.join(output_dir, output_filename)

            # Save the DataFrame to CSV (NaN values will be written as empty strings, which PostgreSQL interprets as NULL)
            df.to_csv(output_path, index=False)
            print(f"✅ Successfully saved '{sheet_name}' to: {output_path}")

    except FileNotFoundError:
        print(f"❌ Error: The file '{excel_file_path}' was not found. Ensure it is in the same directory.")
    except Exception as e:
        print(f"❌ An error occurred: {e}")

# --- Configuration ---
# Use the file name of your Excel document
EXCEL_FILE = 'LA Test data for CDR.xlsx'
# Set the output directory to your mounted volume folder
OUTPUT_DIRECTORY = '../init_db' 

# --- Run the conversion ---
if __name__ == '__main__':
    excel_to_csv_by_sheet(EXCEL_FILE, output_dir=OUTPUT_DIRECTORY)