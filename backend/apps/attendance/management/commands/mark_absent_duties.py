from datetime import datetime

from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from apps.attendance.services import mark_absent_duties


class Command(BaseCommand):
    help = 'Mark missed scheduled duties as ABSENT once the configured grace period has elapsed.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='List eligible schedule IDs without writing ABSENT attendance records.',
        )
        parser.add_argument(
            '--as-of',
            type=str,
            default=None,
            help='Optional ISO-8601 timestamp override for evaluation (defaults to current server time).',
        )

    def handle(self, *args, **options):
        as_of_dt = None
        if options['as_of']:
            try:
                as_of_dt = datetime.fromisoformat(options['as_of'])
            except ValueError as exc:
                raise CommandError(f'Invalid --as-of timestamp: {exc}') from exc
            if timezone.is_naive(as_of_dt):
                as_of_dt = timezone.make_aware(as_of_dt, timezone.get_current_timezone())

        marked_ids = mark_absent_duties(as_of=as_of_dt, dry_run=options['dry_run'])
        mode = 'Dry run' if options['dry_run'] else 'Marked ABSENT'
        self.stdout.write(
            self.style.SUCCESS(f'{mode}: {len(marked_ids)} schedule(s) -> {marked_ids}')
        )
