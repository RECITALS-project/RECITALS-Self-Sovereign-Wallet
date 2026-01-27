import Ajv from 'ajv'
import addFormats from 'ajv-formats'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const ajv = new Ajv({ allErrors: true, strict: false })
addFormats(ajv)

interface ValidationResult {
  valid: boolean
  errors?: any[]
  schemaPath?: string
}

export class SchemaValidator {
  /**
   * Validate credential data against issuer's schema
   * Looks for schema in src/issuer/schemas/ folder
   */
  static async validateCredential(
    credentialType: string,
    credentialData: any
  ): Promise<ValidationResult> {
    try {
      // Resolve path to issuer schemas folder
      const schemaPath = path.join(__dirname, `../issuer/schemas/${credentialType}.json`)

      if (!fs.existsSync(schemaPath)) {
        console.warn(`⚠️  Schema not found for ${credentialType}`)
        return { valid: true, schemaPath }
      }

      const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'))
      let validate = ajv.getSchema(schema.$id)
      if (!validate) {
        validate = ajv.compile(schema)
      }
      const isValid = validate(credentialData)

      if (!isValid) {
        console.error(`❌ Schema validation failed for ${credentialType}:`, validate.errors)
        return {
          valid: false,
          errors: validate.errors || [],
          schemaPath
        }
      }

      console.log(`✅ Schema validation passed for ${credentialType}`)
      return { valid: true, schemaPath }

    } catch (err) {
      console.error('❌ Schema validation error:', err)
      return {
        valid: false,
        errors: [{ message: 'Schema validation system error', error: String(err) }]
      }
    }
  }

  /**
   * Format validation errors into human-readable messages
   */
  static formatValidationErrors(errors?: any[]): string[] {
    if (!errors || errors.length === 0) return []

    return errors.map(err => {
      const field = err.instancePath || err.params?.missingProperty || 'root'
      const message = err.message || 'Unknown error'
      return `${field}: ${message}`
    })
  }

  /**
   * Get schema URL from credential type
   */
  static getSchemaUrl(credentialType: string): string {
    return `https://schema.recitals.org/${credentialType}/v1`
  }
}
