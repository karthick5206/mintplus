package com.mintplus.view.AccountSetting;

import android.content.Intent;
import android.graphics.Color;
import android.graphics.Paint;
import android.net.Uri;
import android.os.Bundle;
import android.text.Html;
import android.text.TextUtils;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.widget.AppCompatImageView;
import androidx.appcompat.widget.AppCompatTextView;
import androidx.recyclerview.widget.RecyclerView;

import com.google.android.material.bottomsheet.BottomSheetDialogFragment;
import com.google.gson.Gson;
import com.mintplus.R;
import com.mintplus.data.network.response.OrdersResponse;
import com.mintplus.di.utility.Utils;
import com.mintplus.view.AccountSetting.adapter.ProductListAdapter;

import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.Date;

import butterknife.ButterKnife;

public class ShowOrderDetails extends BottomSheetDialogFragment implements View.OnClickListener {


    public static double mIndivOffer = 0.0;
    private String mInvoiceUrl=null;

    public static ShowOrderDetails newInstance(String aGson, int aPosition) {
        ShowOrderDetails aPaymentBottomSheet = new ShowOrderDetails();
        Bundle bundle = new Bundle();
        bundle.putSerializable("Details", aGson);
        bundle.putInt("position", aPosition);
        aPaymentBottomSheet.setArguments(bundle);
        return aPaymentBottomSheet;
    }

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View aView = inflater.inflate(R.layout.orderbottomsheet, container, false);
        ButterKnife.bind(this, aView);
        return aView;
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        super.onViewCreated(view, savedInstanceState);
        Variableinit();
    }

    private void Variableinit() {
        int aPosition = getArguments().getInt("position", 0);
        OrdersResponse aModel = new Gson().fromJson(getArguments().getString("Details"), OrdersResponse.class);
        AppCompatTextView aItemtotallabel = getView().findViewById(R.id.itemtotallabel);
        AppCompatTextView aOrderIdvalue = getView().findViewById(R.id.orderIdvalue);
        AppCompatTextView aOrderDatevalue = getView().findViewById(R.id.orderdatevalue);
        AppCompatImageView aAddressIcon = getView().findViewById(R.id.addresstypeicon);
        AppCompatTextView aAddressTypename = getView().findViewById(R.id.addresstype);
        AppCompatTextView aAddressdetailsname = getView().findViewById(R.id.addressdetails);
        RecyclerView aProductListview = getView().findViewById(R.id.productslistview);
        AppCompatTextView aItemTotalvalue = getView().findViewById(R.id.itemtotalvalue);
        AppCompatTextView aGstTotalvalue = getView().findViewById(R.id.gstvalue);
        AppCompatTextView aDeliveryvalue = getView().findViewById(R.id.deliveryvalue);
        AppCompatTextView aPaidby = getView().findViewById(R.id.paidbylabel);
        AppCompatTextView aTotalBill = getView().findViewById(R.id.totalbill);
        AppCompatTextView aOrderAddressTitle = getView().findViewById(R.id.orderaddress);
        AppCompatTextView aGSTLabel = getView().findViewById(R.id.gstlabel);
        AppCompatTextView aDeliveryLabel = getView().findViewById(R.id.deliverylabel);
        AppCompatTextView aRewardsLabel = getView().findViewById(R.id.rewardslabel);
        AppCompatTextView aRewardsDetail = getView().findViewById(R.id.rewardsvalue);
        AppCompatTextView aOrderLabel = getView().findViewById(R.id.offerlabel);
        AppCompatTextView aOrdeDetail = getView().findViewById(R.id.offervalue);
        AppCompatTextView aInvoice=getView().findViewById(R.id.invoice);


        if (aModel.OrderList.get(aPosition).OrderStatus.equalsIgnoreCase("ORDCLD")) {
            aInvoice.setText("Order Cancelled");
        } else{
            if (Utils.isEmpty(aModel.OrderList.get(aPosition).InvoiceURL)) {
                aInvoice.setVisibility(View.GONE);
            }else {
                aInvoice.setVisibility(View.VISIBLE);
                mInvoiceUrl=aModel.OrderList.get(aPosition).InvoiceURL;
                aInvoice.setPaintFlags(aInvoice.getPaintFlags()|Paint.UNDERLINE_TEXT_FLAG);
                aInvoice.setOnClickListener(this);
            }
        }

        if (!Utils.isEmpty(aModel.OrderList.get(aPosition).ProductList.get(0).mrp) && !Utils.isEmpty(aModel.OrderList.get(aPosition).ProductList.get(0).price)) {
            double aDiffOff = Double.parseDouble(aModel.OrderList.get(aPosition).ProductList.get(0).mrp) - Double.parseDouble(aModel.OrderList.get(aPosition).ProductList.get(0).price);
            if (!TextUtils.isEmpty(aModel.OrderList.get(aPosition).ProductList.get(0).couponamount)&& !aModel.OrderList.get(aPosition).ProductList.get(0).couponamount.equalsIgnoreCase("0")) {
                //String aLabel = "Item Total (" + "<font color='#008000'>" + "MRP" + "</font>)";
                String aLabel = "Item Total";
                aItemtotallabel.setText(Html.fromHtml(aLabel));
            } else {
                if (aDiffOff != 0) {
                    String aLabel = "Item Total (" + "<font color='#008000'>" + "You Saved " + "\u20b9" + Math.round(aDiffOff) + "</font>)";
                    aItemtotallabel.setText(Html.fromHtml(aLabel));
                } else {
                    String aLabel = "Item Total";
                    aItemtotallabel.setText(Html.fromHtml(aLabel));
                }
            }

        } else {
            String aLabel = "Item Total";
            aItemtotallabel.setText(Html.fromHtml(aLabel));
        }

        if (!Utils.isEmpty(aModel.OrderList.get(aPosition).OfferCode)) {
            aOrderLabel.setVisibility(View.VISIBLE);
            aOrdeDetail.setVisibility(View.VISIBLE);
            double aOffAmt = Double.parseDouble(aModel.OrderList.get(aPosition).OfferAmount);

            aOrdeDetail.setText("- " + "\u20b9" + String.format("%.02f", aOffAmt));
        } else {
            aOrderLabel.setVisibility(View.GONE);
            aOrdeDetail.setVisibility(View.GONE);
        }
        if (!Utils.isEmpty(aModel.OrderList.get(aPosition).Rewards)) {
            if (aModel.OrderList.get(aPosition).Rewards.equalsIgnoreCase("0")) {
                aRewardsLabel.setVisibility(View.GONE);
                aRewardsDetail.setVisibility(View.GONE);
            } else {
                aRewardsLabel.setVisibility(View.VISIBLE);
                aRewardsDetail.setVisibility(View.VISIBLE);
                aRewardsDetail.setTextColor(Color.RED);
                aRewardsDetail.setText("\u20b9" + aModel.OrderList.get(aPosition).Rewards);
            }
        } else {
            aRewardsLabel.setVisibility(View.GONE);
            aRewardsDetail.setVisibility(View.GONE);
        }
        aOrderAddressTitle.setPaintFlags(aOrderAddressTitle.getPaintFlags() | Paint.UNDERLINE_TEXT_FLAG);
        double aOfferAmt = 0.0;
        if (!Utils.isEmpty(aModel.OrderList.get(aPosition).OfferAmount)) {
            aOfferAmt = Double.parseDouble(aModel.OrderList.get(aPosition).OfferAmount);
        }
        if (aModel.OrderList.get(aPosition).ProductList.get(0).ShowGST == 0) {
            aGSTLabel.setVisibility(View.GONE);
            aGstTotalvalue.setVisibility(View.GONE);

            double aTotalProductPrice = 0.0;
            if (aModel.OrderList.get(aPosition).ProductList.size() == 1) {
                aTotalProductPrice = Double.parseDouble(aModel.OrderList.get(aPosition).ProductList.get(0).units) * Double.parseDouble(aModel.OrderList.get(aPosition).ProductList.get(0).price);
            } else {
                for (int a = 0; a < aModel.OrderList.get(aPosition).ProductList.size(); a++) {

                    if (aTotalProductPrice == 0.0) {
                        aTotalProductPrice = Double.parseDouble(aModel.OrderList.get(aPosition).ProductList.get(a).units) * Double.parseDouble(aModel.OrderList.get(aPosition).ProductList.get(a).price);
                    } else {
                        aTotalProductPrice = aTotalProductPrice + (Double.parseDouble(aModel.OrderList.get(aPosition).ProductList.get(a).units) * Double.parseDouble(aModel.OrderList.get(aPosition).ProductList.get(a).price));
                    }
                }
            }
            aItemTotalvalue.setText("\u20b9" + String.format("%.02f", aTotalProductPrice));
        } else {
            double aCouponAmt = Double.parseDouble(aModel.OrderList.get(aPosition).ProductList.get(0).couponamount);
            double aTotalProductPrice = 0.0;
            if (aCouponAmt > 0) {
                double aTotalQuantity = 0.0;
                for (int a = 0; a < aModel.OrderList.get(aPosition).ProductList.size(); a++) {
                    if (aTotalQuantity == 0.0) {
                        aTotalQuantity = Double.parseDouble(aModel.OrderList.get(aPosition).ProductList.get(a).units);
                    } else
                        aTotalQuantity = aTotalQuantity + Double.parseDouble(aModel.OrderList.get(aPosition).ProductList.get(a).units);
                }
                mIndivOffer = aTotalQuantity;


                for (int a = 0; a < aModel.OrderList.get(aPosition).ProductList.size(); a++) {
                    if (aTotalProductPrice == 0.0) {
                        aTotalProductPrice = Double.parseDouble(aModel.OrderList.get(aPosition).ProductList.get(a).units) * Double.parseDouble(aModel.OrderList.get(aPosition).ProductList.get(a).price);
                    } else {
                        aTotalProductPrice = aTotalProductPrice + Double.parseDouble(aModel.OrderList.get(aPosition).ProductList.get(a).units) * Double.parseDouble(aModel.OrderList.get(aPosition).ProductList.get(a).price);
                    }
                }
                double aGstCal = Double.parseDouble(aModel.OrderList.get(aPosition).GSTTotal);
                aItemTotalvalue.setText("\u20b9" + String.format("%.02f", aTotalProductPrice));
                aGstTotalvalue.setText("\u20b9" + String.format("%.02f", aGstCal));

            } else {
                for (int a = 0; a < aModel.OrderList.get(aPosition).ProductList.size(); a++) {
                    if (aTotalProductPrice == 0.0) {
                        aTotalProductPrice = Double.parseDouble(aModel.OrderList.get(aPosition).ProductList.get(a).units) * Double.parseDouble(aModel.OrderList.get(aPosition).ProductList.get(a).price);
                    } else {
                        aTotalProductPrice = aTotalProductPrice + Double.parseDouble(aModel.OrderList.get(aPosition).ProductList.get(a).units) * Double.parseDouble(aModel.OrderList.get(aPosition).ProductList.get(a).price);
                    }
                }
                double aGstCal = Double.parseDouble(aModel.OrderList.get(aPosition).GSTTotal);
                aItemTotalvalue.setText("\u20b9" + String.format("%.02f", aTotalProductPrice));
                aGstTotalvalue.setText("\u20b9" + String.format("%.02f", aGstCal));
            }


        }

        if (aModel.OrderList.get(aPosition).ProductList.get(0).ShowDelivery == 0) {
            aDeliveryLabel.setVisibility(View.GONE);
            aDeliveryvalue.setVisibility(View.GONE);
        } else {
            double aDeliveryCost = 0.0;
            for (int a = 0; a < aModel.OrderList.get(aPosition).ProductList.size(); a++) {
                if (aDeliveryCost == 0.0) {
                    aDeliveryCost = Double.parseDouble(aModel.OrderList.get(aPosition).ProductList.get(a).DeliveryCost);
                } else {
                    aDeliveryCost = aDeliveryCost + Double.parseDouble(aModel.OrderList.get(aPosition).ProductList.get(a).DeliveryCost);
                }

            }
            if (aDeliveryCost == 0.0)
                aDeliveryvalue.setText("Free");
            else
                aDeliveryvalue.setText("\u20b9" + String.format("%.02f", aDeliveryCost));
        }

//        double aOrderAmt = Double.parseDouble(aModel.OrderList.get(aPosition).OrderCost);
//        if (!Utils.isEmpty(aModel.OrderList.get(aPosition).Rewards)) {
//            double aRewardsAmt = Double.parseDouble(aModel.OrderList.get(aPosition).Rewards);
//            aOrderAmt=aOrderAmt-aRewardsAmt;
//            aTotalBill.setText("Bill Total     " + "\u20b9" + String.format("%.02f", aOrderAmt));
//        } else
//            aTotalBill.setText("Bill Total     " + "\u20b9" + String.format("%.02f", aOrderAmt));

        double aOrderAmt = SumOfOrderAmt(aModel, aPosition);
        aOrderAmt = Math.round(aOrderAmt);
        if (!Utils.isEmpty(aModel.OrderList.get(aPosition).Rewards)) {
            double aRewardsAmt = Double.parseDouble(aModel.OrderList.get(aPosition).Rewards);
            aOrderAmt = aOrderAmt - aRewardsAmt - aOfferAmt;
            aOrderAmt = Math.round(aOrderAmt);
            aTotalBill.setText("Bill Total     " + "\u20b9" + String.format("%.02f", aOrderAmt));
        } else
            aTotalBill.setText("Bill Total     " + "\u20b9" + String.format("%.02f", aOrderAmt));


        if (TextUtils.isEmpty(aModel.OrderList.get(aPosition).PaymentMode)) {
            aPaidby.setText("Payment Failed");
        } else {
            if (aModel.OrderList.get(aPosition).PaymentMode.equalsIgnoreCase("COD")) {
                aPaidby.setText("Paid by COD");
            } else if (aModel.OrderList.get(aPosition).PaymentMode.equalsIgnoreCase("UPI")) {
                aPaidby.setText("Paid by UPI");
            } else if (aModel.OrderList.get(aPosition).PaymentMode.equalsIgnoreCase("DEBIT_CARD")) {
                aPaidby.setText("Paid by Debit Card");
            } else if (aModel.OrderList.get(aPosition).PaymentMode.equalsIgnoreCase("ONLINE")) {
                aPaidby.setText("Paid by Cash Free");
            } else if (aModel.OrderList.get(aPosition).PaymentMode.equalsIgnoreCase("CREDIT_CARD")) {
                aPaidby.setText("Paid by Credit Card");
            } else {
                aPaidby.setText("Paid by " + aModel.OrderList.get(aPosition).PaymentMode);
            }
        }


        aOrderIdvalue.setText("# " + aModel.OrderList.get(aPosition).OrderID);
        try {
            SimpleDateFormat format1 = new SimpleDateFormat("yyyy-MM-dd");
            SimpleDateFormat format2 = new SimpleDateFormat("dd-MMM-yyyy");
            Date aDate = format1.parse(aModel.OrderList.get(aPosition).OrderDate);
            aOrderDatevalue.setText(format2.format(aDate));
        } catch (ParseException e) {
            e.printStackTrace();
        }

        if (aModel.OrderList.get(aPosition).AddressType.equalsIgnoreCase("Home"))
            aAddressIcon.setImageResource(R.drawable.ic_home);
        else if (aModel.OrderList.get(aPosition).AddressType.equalsIgnoreCase("Office"))
            aAddressIcon.setImageResource(R.drawable.ic_officeaddress);
        else
            aAddressIcon.setImageResource(R.drawable.ic_locationaddress);

        aAddressTypename.setText(aModel.OrderList.get(aPosition).AddressType);
        String aAddressDetails = aModel.OrderList.get(aPosition).HouseNo + "," + aModel.OrderList.get(aPosition).Address + "," + aModel.OrderList.get(aPosition).City + "," + aModel.OrderList.get(aPosition).Landmark + "," + aModel.OrderList.get(aPosition).District + " " + aModel.OrderList.get(aPosition).Pincode;
        aAddressdetailsname.setText(aAddressDetails);
        aProductListview.setAdapter(new ProductListAdapter(aModel.OrderList.get(aPosition).ProductList));
    }

    private double SumOfOrderAmt(OrdersResponse aModel, int aPos) {

        double aAmt = 0.0;
        if (aModel.OrderList.get(aPos).ProductList.size() == 1) {
            aAmt = Double.parseDouble(aModel.OrderList.get(aPos).ProductList.get(0).units) * Double.parseDouble(aModel.OrderList.get(aPos).ProductList.get(0).price);
        } else {
            for (int a = 0; a < aModel.OrderList.get(aPos).ProductList.size(); a++) {

                if (aAmt == 0.0) {
                    aAmt = Double.parseDouble(aModel.OrderList.get(aPos).ProductList.get(a).units) * Double.parseDouble(aModel.OrderList.get(aPos).ProductList.get(a).price);
                } else {
                    aAmt = aAmt + Double.parseDouble(aModel.OrderList.get(aPos).ProductList.get(a).units) * Double.parseDouble(aModel.OrderList.get(aPos).ProductList.get(a).price);
                }
            }
        }

        if (aModel.OrderList.get(aPos).ProductList.get(0).ShowGST == 1) {
            if (!Utils.isEmpty(aModel.OrderList.get(aPos).GSTTotal)) {
                aAmt = aAmt + Double.parseDouble(aModel.OrderList.get(aPos).GSTTotal);
            }
        }

        return aAmt;
    }

    @Override
    public void onClick(View v) {
        Intent browserIntent = new Intent(Intent.ACTION_VIEW, Uri.parse(mInvoiceUrl));
        startActivity(browserIntent);
    }
}
