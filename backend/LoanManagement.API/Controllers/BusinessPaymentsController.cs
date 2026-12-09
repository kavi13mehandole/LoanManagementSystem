
using System.Security.Claims;
using LoanManagement.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LoanManagement.API.Controllers;

[ApiController]
[Route("api/business/payments")]
[Authorize(Roles = "Business")]
public class BusinessPaymentsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public BusinessPaymentsController(ApplicationDbContext context)
    {
        _context = context;
    }

    private int GetUserId()
    {
        return int.Parse(
            User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    }

    // Get Pending Payments for Logged-in Business
    [HttpGet("pending")]
    public async Task<IActionResult> GetPendingPayments(
        CancellationToken cancellationToken)
    {
        var userId = GetUserId();

        var payments = await _context.Payments
            .AsNoTracking()
            .Where(p =>
                p.PaymentStatus == "PendingVerification" &&
                p.Schedule.Loan.Application.LoanProduct.Business.UserId == userId)
            .OrderBy(p => p.PaymentDate)
            .Select(p => new
            {
                p.PaymentId,
                p.ScheduleId,
                p.TransactionReference,
                p.Amount,
                p.PaymentMethod,
                p.PaymentDate,

                LoanNumber = p.Schedule.Loan.LoanNumber,
                CustomerName =
                    p.Schedule.Loan.Application.Customer.FirstName + " " +
                    p.Schedule.Loan.Application.Customer.LastName,

                ProductName =
                    p.Schedule.Loan.Application.LoanProduct.ProductName,

                p.Schedule.InstallmentNumber,
                p.Schedule.DueDate,
                EmiAmount = p.Schedule.Emiamount
            })
            .ToListAsync(cancellationToken);

        return Ok(payments);
    }

    // Confirm Payment Received
    [HttpPut("{paymentId:int}/confirm")]
    public async Task<IActionResult> ConfirmPayment(
        int paymentId,
        CancellationToken cancellationToken)
    {
        var userId = GetUserId();

        var payment = await _context.Payments
            .Include(p => p.Schedule)
            .FirstOrDefaultAsync(
                p => p.PaymentId == paymentId &&
                     p.Schedule.Loan.Application.LoanProduct.Business.UserId == userId,
                cancellationToken);

        if (payment == null)
            return NotFound(new { message = "Payment not found." });

        if (payment.PaymentStatus != "PendingVerification")
        {
            return BadRequest(new
            {
                message = "This payment is no longer pending verification."
            });
        }

        var schedule = payment.Schedule;

        if (schedule.PaymentStatus == "Paid")
        {
            return BadRequest(new
            {
                message = "This EMI is already paid."
            });
        }

        var outstandingAmount = schedule.Emiamount - schedule.PaidAmount;

        if (payment.Amount <= 0 || payment.Amount > outstandingAmount)
        {
            return BadRequest(new
            {
                message = "Invalid payment amount for this EMI."
            });
        }

        await using var transaction =
            await _context.Database.BeginTransactionAsync(cancellationToken);

        try
        {
            // Business confirms that payment was received.
            payment.PaymentStatus = "Confirmed";

            // Update EMI only after business confirmation.
            schedule.PaidAmount += payment.Amount;

            if (schedule.PaidAmount >= schedule.Emiamount)
            {
                schedule.PaidAmount = schedule.Emiamount;
                schedule.PaymentStatus = "Paid";
            }

            await _context.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);

            return Ok(new
            {
                message = "Payment confirmed successfully.",
                paymentId = payment.PaymentId,
                paymentStatus = payment.PaymentStatus,
                scheduleId = schedule.ScheduleId,
                paidAmount = schedule.PaidAmount,
                emiStatus = schedule.PaymentStatus
            });
        }
        catch
        {
            await transaction.RollbackAsync(cancellationToken);
            throw;
        }
    }

    // Reject Payment
    [HttpPut("{paymentId:int}/reject")]
    public async Task<IActionResult> RejectPayment(
        int paymentId,
        CancellationToken cancellationToken)
    {
        var userId = GetUserId();

        var payment = await _context.Payments
            .FirstOrDefaultAsync(
                p => p.PaymentId == paymentId &&
                     p.Schedule.Loan.Application.LoanProduct.Business.UserId == userId,
                cancellationToken);

        if (payment == null)
            return NotFound(new { message = "Payment not found." });

        if (payment.PaymentStatus != "PendingVerification")
        {
            return BadRequest(new
            {
                message = "This payment is no longer pending verification."
            });
        }

        payment.PaymentStatus = "Rejected";

        // EMI PaidAmount and PaymentStatus remain unchanged.

        await _context.SaveChangesAsync(cancellationToken);

        return Ok(new
        {
            message = "Payment rejected successfully.",
            paymentId = payment.PaymentId,
            paymentStatus = payment.PaymentStatus
        });
    }
}
