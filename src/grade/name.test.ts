import { describe, it, expect } from 'vitest';
import { normalizeName, gradeName, allowedDistance } from './name';

describe('normalizeName', () => {
  it('소문자·공백·기호 제거', () => expect(normalizeName(' Dabigatran-Etexilate ')).toBe('dabigatranetexilate'));
  it('그리스 문자 통일', () => expect(normalizeName('β-Keto acid')).toBe(normalizeName('beta keto acid')));
  it('프라임·괄호 제거', () => expect(normalizeName("dAMP (2'-deoxy)")).toBe('damp2deoxy'));
});

describe('allowedDistance', () => {
  it('6자 이하 0, 7~10자 1, 11자 이상 2', () => {
    expect(allowedDistance(6)).toBe(0);
    expect(allowedDistance(7)).toBe(1);
    expect(allowedDistance(10)).toBe(1);
    expect(allowedDistance(11)).toBe(2);
  });
});

describe('gradeName', () => {
  const ans = ['alfetanil', 'alfentanil', '알펜타닐'];
  it('정확히 맞음', () => expect(gradeName('Alfentanil', ans)).toEqual({ ok: true, exact: true, matched: 'alfentanil' }));
  it('한국어 발음', () => expect(gradeName('알펜타닐', ans).ok).toBe(true));
  it('오타 1자 허용(7~10자)', () => expect(gradeName('alfentanl', ans)).toMatchObject({ ok: true, exact: false }));
  it('짧은 이름은 오타 불허', () => expect(gradeName('urae', ['urea']).ok).toBe(false));
  it('빈 입력은 오답', () => expect(gradeName('  ', ans).ok).toBe(false));
  it('완전히 다른 이름', () => expect(gradeName('fentanyl', ['diazepam']).ok).toBe(false));
  it('가장 가까운 정답을 알려 줌', () => expect(gradeName('alfentanyl', ans).matched).toBe('alfentanil'));
});
