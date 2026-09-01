import { BadRequestException } from '@nestjs/common';
import type { ValidationError } from '@nestjs/common';

function collectCodes(errors: ValidationError[]): string[] {
  return errors.flatMap((error) => {
    const ownCodes = Object.values(error.constraints ?? {});
    const childCodes = error.children?.length ? collectCodes(error.children) : [];
    return [...ownCodes, ...childCodes];
  });
}

export function validationExceptionFactory(errors: ValidationError[]) {
  const codes = [...new Set(collectCodes(errors))];
  return new BadRequestException({ statusCode: 400, error: 'VALIDATION_ERROR', codes });
}
