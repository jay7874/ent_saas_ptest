import { Router } from 'express';
import * as ctrl from '../controllers/orgController';
import { authenticate, requireOrgMember } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

const router = Router();

// All org routes require auth
router.use(authenticate);

router.get('/:orgId', requireOrgMember(), ctrl.getOrg);

router.get('/:orgId/usage', requireOrgMember(), ctrl.getUsageStats);

router.get('/:orgId/activity', requireOrgMember(), ctrl.getActivityLogs);

router.get('/:orgId/members', requireOrgMember(), ctrl.getMembers);

router.delete('/:orgId/members/:userId', requireOrgMember('ADMIN'), ctrl.removeMember);

router.get('/:orgId/invites', requireOrgMember('ADMIN'), ctrl.listInvites);

router.post('/:orgId/invites',
  requireOrgMember('ADMIN'),
  validateBody({ email: { required: true, type: 'email' } }),
  ctrl.inviteMember
);

router.delete('/:orgId/invites/:inviteId', requireOrgMember('ADMIN'), ctrl.cancelInvite);

router.post('/accept-invite', validateBody({ token: { required: true } }), ctrl.acceptInvite);

router.post('/:orgId/api-key/regenerate', requireOrgMember('ADMIN'), ctrl.regenerateApiKey);

export default router;
